from functools import cached_property, reduce
from typing import Any, Dict, List, Literal, NewType, Tuple, TYPE_CHECKING

import numpy as np
import pandas as pd
from numpy._typing import NDArray
from pydantic import BaseModel, Field, field_validator, HttpUrl

from app.schemas.common import SandboxId
from app.schemas.const import MapSource, SpecVar, TimeOfDay, Weather
from app.utils.logger import get_logger

if TYPE_CHECKING:
    from app.simulator import Direction
else:
    Direction = Any

logger = get_logger('state')

Position = Tuple[int, int]  # x,y 轴位置
Index = Tuple[int, int]  # 2D矩阵索引位置
PlayerID = NewType('PlayerID', str)
AgentID = NewType('AgentID', str)
SpriteID = NewType('SpriteID', str)


class Environment(BaseModel):
    weather: Weather = Field(default=Weather.SUNNY, description='当前天气')
    time_of_day: TimeOfDay = Field(default=TimeOfDay.MORNING, description='时间段')


class Agent(BaseModel):
    sprite_id: SpriteID = Field(description='精灵素材 id')
    agent_id: AgentID = Field(description='智能体 id')
    name: str = Field(description='智能体名称')
    position: Position = Field(description='智能体xy位置', max_length=2, min_length=2)
    direction: Direction = Field(description='对象朝向')
    attrs: dict = Field(description='智能体属性')

    @field_validator('sprite_id', 'agent_id', mode='before')
    def unify_id_str(cls, v):
        return str(v)

    @property
    def index(self) -> Index:
        """矩阵索引用，position[1] 是第1维，position[0]是第2维"""
        return tuple([self.position[1], self.position[0]])


class Player(BaseModel):
    sprite_id: SpriteID = Field(description='玩家精灵素材 id')
    player_id: PlayerID = Field(description='玩家 id')
    name: str = Field(description='玩家名称')
    position: Position = Field(description='玩家xy位置', max_length=2, min_length=2)
    direction: Direction = Field(description='对象朝向')
    attrs: dict = Field(description='玩家属性')

    @field_validator('sprite_id', 'player_id', mode='before')
    def unify_id_str(cls, v):
        return str(v)

    @property
    def index(self) -> Index:
        """矩阵索引用，position[1] 是第1维，position[0]是第2维"""
        return tuple([self.position[1], self.position[0]])


class GridData(BaseModel):
    name: str = Field('grid', description='网格名称')
    grid: List[List[int]] = Field(description='网格标记')

    @property
    def grid_with_name(self) -> NDArray[np.str_]:
        arr = np.array(self.grid).astype(str)
        idx_bool = (arr != '0')
        arr[idx_bool] = self.name
        arr[~idx_bool] = ''
        return arr

    def sparse_pos_ls(self) -> List[Position]:
        indices = self.sparse_indices()
        return [(int(x), int(y)) for x, y in zip(indices[1], indices[0])]

    def sparse_indices(self) -> Tuple[NDArray[np.int64], NDArray[np.int64]]:
        return np.where(np.array(self.grid) > 0)


class MapGrid(BaseModel):
    areas: List[GridData] = Field(description='地区区域信息')
    collision: GridData = Field(description='碰撞区域')
    obstacle: GridData = Field(description='视线阻挡区域')

    @property
    def shape(self) -> Tuple[int, int]:
        return self.height, self.width

    @cached_property
    def stack_area_desc(self) -> NDArray[np.str_]:
        arrs = [self.collision.grid_with_name] + [x.grid_with_name for x in self.areas if x.name != SpecVar.COLLISION]
        return np.array(arrs)

    @cached_property
    def compress_area_desc(self) -> NDArray[np.str_]:
        result = np.zeros(shape=self.shape).astype(str)
        for arr in [x.grid_with_name for x in self.areas] + [self.collision.grid_with_name]:
            bool_indices = np.where(arr != '')
            result[bool_indices] = arr[bool_indices]
        return result

    @property
    def width(self) -> int:
        return len(self.collision.grid[0])

    @property
    def height(self) -> int:
        return len(self.collision.grid)

    @property
    def walkable(self) -> NDArray[np.int64]:
        return (np.array(self.collision.grid) == 0).astype(int)

    @cached_property
    def map_legend(self) -> Dict[str, str]:
        return {area.name: chr(ord('a')+idx) for idx, area in enumerate(self.areas)}

    def sub_area_desc(
            self,
            center: Index = None,
            scope: int = -1,
            with_collisions: bool = True,
            only_straight: bool = True
    ) -> Dict[Index, str]:
        if scope != -1:
            center_x, center_y = center
            start_x = max(center_x - scope, 0)
            end_x = min(center_x + scope + 1, self.height)
            start_y = max(center_y - scope, 0)
            end_y = min(center_y + scope + 1, self.width)
        else:
            start_x, start_y = 0, 0
            end_x, end_y = self.height, self.width

        dfs = [pd.DataFrame(x) for x in self.stack_area_desc]
        dfs_stack_view = [
            pd.DataFrame(df.iloc[start_x: end_x, start_y: end_y].stack().items(), columns=['index', str(idx)])
            for idx, df in enumerate(dfs)
        ]
        df = reduce(lambda x, y: pd.merge(x, y, on='index'), dfs_stack_view)
        df['desc'] = df[df.columns[1:]].apply(lambda x: [layer_name for layer_name in x if layer_name], axis=1)
        df['desc'] = df['desc'].apply(
            lambda x: SpecVar.COLLISION.value if SpecVar.COLLISION.value in x else '-'.join(x))

        if not with_collisions:
            df = df[df['desc'] != SpecVar.COLLISION.value]

        if only_straight:
            df = df[df['index'].apply(lambda x: x[0] == center[0] or x[1] == center[1])].reset_index(drop=True)

        result = {item['index']: item['desc'] for _, item in df[['index', 'desc']].iterrows()}
        return result

    def is_collisions_pos(self, pos: Position) -> bool:
        return self.collision.grid[pos[1]][pos[0]] != 0

    def fill_pos_with_area_desc(self, pos_ls: List[Position]) -> Dict[Position, str]:
        idx2desc = self.sub_area_desc(center=(0, 0), scope=-1, only_straight=False, with_collisions=True)
        result = {(index[1], index[0]): desc for index, desc in idx2desc.items() if (index[1], index[0]) in pos_ls}
        return result


class MapFile(BaseModel):
    type: Literal['tilemapTiledJSON', 'image'] = Field(description='类型')
    key: str = Field(description='匹配素材key')
    url: str = Field(description='文件名称')


class MapMaterial(BaseModel):
    path: str = Field(description='文件路径')
    files: List[MapFile] = Field(description='文件信息列表')


class CharacterFile(BaseModel):
    type: str = Field(description='类型')
    key: SpriteID = Field(description='匹配素材key')
    textureURL: str = Field(description='文件')
    atlasURL: str = Field(description='sprite.json 文件')

    @field_validator('key', mode='before')
    def unify_key_str(cls, v):
        return str(v)


class CharacterMaterial(BaseModel):
    path: str = Field(description='文件路径')
    files: list[CharacterFile] = Field(description='素材列表')


class Materials(BaseModel):
    map: MapMaterial = Field(description='地图素材列表')
    players: CharacterMaterial = Field(description='玩家素材')
    agents: CharacterMaterial = Field(description='智能体素材')

    def delete_agent(self, sprite_id: SpriteID):
        self.agents.files = [x for x in self.agents.files if x.key != sprite_id]


class MapConfig(BaseModel):
    key: Literal['map'] = Field(default='map', description='地图素材 key 值')
    tileWidth: int = Field(description='网格元素宽')
    tileHeight: int = Field(description='网格元素高')
    collisionLayer: Literal['Collisions'] = Field(SpecVar.COLLISION, description='碰撞层图层名称')


class MapAssets(BaseModel):
    url: HttpUrl = Field(description='素材 base url')
    config: MapConfig = Field(description='地图配置')
    materials: Materials = Field(description='沙盒素材明细')


class World(SandboxId):
    version: str = Field(description='版本号')
    name: str = Field(description="实例名称")
    environment: Environment = Field(description='世界环境')
    width: int = Field(description='网格宽度')
    height: int = Field(description='网格高度')


class Characters(BaseModel):
    players: Dict[PlayerID, Player] = Field(description='玩家列表')
    agents: Dict[AgentID, Agent] = Field(description='智能体列表')

    def all_character_names(self) -> List[str]:
        return [x.name for x in self.players.values()] + [x.name for x in self.agents.values()]

    def all_character_pos(self) -> List[Position]:
        return [x.position for x in self.players.values()] + [x.position for x in self.agents.values()]

    def delete_agent(self, agent_id: AgentID):
        del self.agents[agent_id]


class MapState(BaseModel):
    source: MapSource = Field(description='地图来源')
    world: World = Field(description='世界状态')
    characters: Characters = Field(description='人物角色')


class SandboxState(BaseModel):
    assets: MapAssets = Field(description='沙盒素材信息')
    state: MapState = Field(description='初始化状态')
    grid: MapGrid = Field(description='地图网格信息')

    def update_player(self, player: Player) -> 'SandboxState':
        if player.player_id in self.state.characters.players:
            logger.info(f'update player: {player.player_id}')
            self.state.characters.players[player.player_id] = player
        else:
            logger.info(f'not exist player: {player.player_id}')
        return self

    def update_agent(self, agent: Agent) -> 'SandboxState':
        if agent.agent_id in self.state.characters.agents:
            logger.info(f'update agent: {agent.agent_id}')
            self.state.characters.agents[agent.agent_id] = agent
        else:
            logger.info(f'not exist player: {agent.sprite_id}')
        return self

    def get_all_agent(self) -> List[Agent]:
        return list(self.state.characters.agents.values())

    def get_agent(self, agent_id: str | int) -> Agent:
        return self.state.characters.agents[str(agent_id)]

    def delete_agent(self, agent_id: str | int):
        agent = self.get_agent(str(agent_id))
        self.state.characters.delete_agent(agent.agent_id)

        # 只删没有使用的 sprite_id
        if sum([1 for x in self.state.characters.agents.values() if x.sprite_id == agent.sprite_id]) == 0:
            self.assets.materials.delete_agent(agent.sprite_id)

    def update_agent_pos(self, agent_id: str | int, x: int, y: int) -> Agent:
        if (agent := self.state.characters.agents.get(str(agent_id), None)) is not None:
            agent.position = (x, y)
            return agent
        return None

    def is_exist_character_name(self, name: str) -> bool:
        return name in self.state.characters.all_character_names()

    def add_agent(self, agent: Agent) -> 'SandboxState':
        self.state.characters.agents[agent.agent_id] = agent
        return self

    def add_player(self, player: Player) -> 'SandboxState':
        self.state.characters.players[player.player_id] = player
        return self

    def add_character_material_file(
            self,
            character_file: CharacterFile,
            file_type: Literal['agent', 'player']
    ) -> 'SandboxState':
        if file_type == 'agent':
            self.assets.materials.agents.files.append(character_file)
        elif file_type == 'player':
            self.assets.materials.players.files.append(character_file)
        return self

    def is_collision_pos(self, pos: Position) -> bool:
        return self.grid.is_collisions_pos(pos=pos)

    def is_free_pos(self, pos: Position) -> bool:
        if self.is_collision_pos(pos):
            return False
        if tuple(pos) in self.state.characters.all_character_pos():
            return False
        return True
