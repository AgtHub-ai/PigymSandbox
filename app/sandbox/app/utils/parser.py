import io
import json
import zipfile
from pathlib import Path
from typing import Awaitable, Callable

import numpy as np

from app.exceptions.exceptions import FileParseErr
from app.schemas.const import MapSource, SpecVar
from app.schemas.state import (
    CharacterMaterial, Characters, Environment, GridData, MapAssets, MapConfig, MapFile, MapGrid, MapMaterial, MapState,
    Materials, SandboxState, World,
)
from app.utils.logger import get_logger

logger = get_logger('parser')


class MapFileParser:

    def __init__(
            self,
            sandbox_name: str,
            sandbox_id: int,
            profile_id: int,
            base_url: str,
            file_saver: Callable[[str, bytes], Awaitable[str]]
    ):
        self.sandbox_name = sandbox_name
        self.sandbox_id = sandbox_id
        self.profile_id = profile_id
        self.base_url = base_url
        self.file_saver = file_saver

    async def parse_from_tile_map(self, content: io.BytesIO | Path) -> SandboxState:
        with zipfile.ZipFile(content, 'r') as zip_ref:
            name_list = zip_ref.namelist()
            logger.info(f'Found {len(name_list)} files: {name_list}')

            # 检查 map.tmj 文件
            for i in name_list:
                if i.endswith('.tmj') and not i.startswith('__MACOSX'):
                    tmj_file = i
                    break
            else:
                raise FileParseErr(detail='*.tmj file not found')

            with zip_ref.open(tmj_file) as map_file:
                tmj_data = json.load(map_file)

            # 检查是否有 Collisions 层
            layer_names = [x['name'] for x in tmj_data['layers']]
            if SpecVar.COLLISION not in layer_names:
                raise FileParseErr(detail='Collision layer not found')

            # 检查 image 的 png 文件是否齐全
            image_sources, image_keys = [], []
            for t in tmj_data['tilesets']:
                if 'image' in t:
                    for name in name_list:
                        if Path(t['image']).name in name:
                            image_sources.append(name)
                            image_keys.append(t['name'])
                            break
                    else:
                        raise FileParseErr(detail=f'Image source not found: {name}')

            logger.info(f'Found {len(image_sources)} images: {image_sources}')

            width, height = tmj_data['width'], tmj_data['height']

            # 处理 grid
            areas, collision, obstacle = [], None, None
            for layer in tmj_data['layers']:
                if 'data' in layer:
                    grid_data = GridData(
                        name=layer['name'],
                        grid=np.array(layer['data']).reshape(height, width)
                    )
                    areas.append(grid_data)
                    if grid_data.name == SpecVar.COLLISION:
                        collision = grid_data
                    if grid_data.name == SpecVar.OBSTACLE:
                        obstacle = grid_data

            if obstacle is None:
                obstacle = GridData(
                    name=SpecVar.OBSTACLE,
                    grid=np.zeros(shape=(height, width))
                )

            # 处理 state
            characters = Characters(players={}, agents={})
            world = World(
                sandbox_id=self.sandbox_id,
                version=tmj_data['version'],
                name=self.sandbox_name,
                environment=Environment(),
                width=width,
                height=height
            )

            # 处理 assets
            base_path = f'pigym/map/{self.profile_id}'

            # 固定上传 .tmj 解析后的文件，转为 json
            tile_map_json_path = f'{base_path}/tilemap.json'
            await self.file_saver(tile_map_json_path, json.dumps(tmj_data).encode('utf-8'))
            files = [MapFile(type='tilemapTiledJSON', key='map', url='tilemap.json')]

            for i, j in zip(image_sources, image_keys):
                p = Path(i)

                files.append(MapFile(type='image', key=j, url=p.name))
                image_path = f'{base_path}/{p.name}'
                with zip_ref.open(str(p)) as f:
                    await self.file_saver(image_path, f.read())

            materials = Materials(
                map=MapMaterial(path=base_path, files=files),
                players=CharacterMaterial(path='', files=[]),
                agents=CharacterMaterial(path='', files=[]),
            )

            map_config = MapConfig(
                key='map',
                tileWidth=tmj_data['tilewidth'],
                tileHeight=tmj_data['tileheight'],
                collisionLayer=SpecVar.COLLISION,
            )

        return SandboxState(
            assets=MapAssets(
                url=self.base_url,
                config=map_config,
                materials=materials,
            ),
            state=MapState(
                source=MapSource.TILED,
                world=world,
                characters=characters,
            ),
            grid=MapGrid(
                areas=areas,
                collision=collision,
                obstacle=obstacle
            )
        )
