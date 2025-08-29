import base64
import io
import itertools
import random
from functools import cached_property
from itertools import cycle
from typing import List, Tuple

import numpy as np
import pandas as pd
import tcod
from langchain_openai import ChatOpenAI
from langfuse import Langfuse
from langfuse.langchain import CallbackHandler
from langfuse.langchain.CallbackHandler import LangchainCallbackHandler
from matplotlib import pyplot as plt
from matplotlib.colors import BoundaryNorm, ListedColormap
from matplotlib.lines import Line2D
from matplotlib.path import Path
from numpy._typing import NDArray
from PIL import Image
from pydantic import BaseModel, Field, PrivateAttr

from app.schemas.const import SpecVar
from app.schemas.state import Position
from app.simulator.schema import Direction


class GridVisualPerceptron:
    """网格带方向锥形视觉"""

    @staticmethod
    def get_fov(
            width: int,
            heigh: int,
            pos: Position,
            obstacles: List[Position]
    ) -> NDArray[np.int64]:
        transparency = np.ones((heigh, width)).astype(bool)
        if len(obstacles) > 0:
            col_index, row_index = zip(*obstacles)
            transparency[list(row_index), list(col_index)] = False
        return tcod.map.compute_fov(transparency=transparency, pov=(pos[1], pos[0])).astype(int)

    @staticmethod
    def get_triangle(
            width: int,
            heigh: int,
            pos: Position,
            breadth: int,
            depth: int,
            direction: Direction,
    ) -> NDArray[np.int64]:
        pos_x, pos_y = pos
        if direction == Direction.DOWN:
            p2 = (pos_x - breadth // 2, pos_y + depth)
            p3 = (pos_x + breadth // 2, pos_y + depth)
        elif direction == Direction.UP:
            p2 = (pos_x - breadth // 2, pos_y - depth)
            p3 = (pos_x + breadth // 2, pos_y - depth)
        elif direction == Direction.LEFT:
            p2 = (pos_x - depth, pos_y - breadth // 2)
            p3 = (pos_x - depth, pos_y + breadth // 2)
        elif direction == Direction.RIGHT:
            p2 = (pos_x + depth, pos_y - breadth // 2)
            p3 = (pos_x + depth, pos_y + breadth // 2)
        else:
            raise Exception(f'direction {direction} not supported')

        points = np.array(list(itertools.product(range(width), range(heigh))))
        triangle_vertices = np.array([pos, p2, p3])
        triangle_path = Path(triangle_vertices)
        inside = triangle_path.contains_points(points)
        inside_points = points[inside]
        grid = np.zeros((width, heigh)).astype(bool)

        if len(inside_points) > 0:
            row_index, col_index = zip(*inside_points)
            grid[list(row_index), list(col_index)] = True
        return grid.T.astype(int)

    @staticmethod
    def get_circle(
            width: int,
            heigh: int,
            pos: Position,
            radius: int
    ) -> NDArray[np.int64]:
        x, y = np.meshgrid(np.arange(0, width, 1), np.arange(0, heigh, 1))
        distance = np.sqrt((pos[0] - x) ** 2 + (pos[1] - y) ** 2)
        distance[distance < radius] = 1
        distance[distance >= radius] = 0
        return distance.astype(int)

    @staticmethod
    def get_visited(
            width: int,
            heigh: int,
            pos_ls: List[Position],
    ):
        visited = np.zeros((heigh, width))
        if len(pos_ls) > 0:
            indices = np.array(pos_ls)
            visited[(indices[:, 1], indices[:, 0])] = 1
        return visited.astype(int)

    @classmethod
    def get_visual_grid(
            cls,
            width: int,
            heigh: int,
            pos: Position,
            obstacles: List[Position],
            visited: List[Position],
            breadth: int,
            depth: int,
            direction: Direction
    ) -> NDArray[np.int64]:
        fov = cls.get_fov(width=width, heigh=heigh, pos=pos, obstacles=obstacles)
        tri = cls.get_triangle(width=width, heigh=heigh, pos=pos, direction=direction, breadth=breadth, depth=depth)
        cir = cls.get_circle(width=width, heigh=heigh, pos=pos, radius=depth)
        vis = cls.get_visited(width=width, heigh=heigh, pos_ls=visited)
        return fov & tri & cir | vis

    @classmethod
    def get_bitmap(
            cls,
            arr: NDArray[np.str_],
            pos: Position,
            obstacles: List[Position],
            visited: List[Position],
            breadth: int,
            depth: int,
            direction: Direction,
            robots: List['Robot'] = None,
            show: bool = False,
            pixel: List[int] = None
    ):
        height, width = arr.shape
        v_grid = cls.get_visual_grid(
            width=width,
            heigh=height,
            visited=visited,
            pos=pos,
            obstacles=obstacles,
            breadth=breadth,
            depth=depth,
            direction=direction
        )

        area_name_ls = [str(x) for x in np.unique(arr)]
        name2idx = {name: idx + 3 for idx, name in enumerate(area_name_ls)}
        df = pd.DataFrame(arr).map(lambda name: name2idx[name])
        df.values[v_grid == 0] = 0
        df.values[pos[1], pos[0]] = 1

        robots = robots or []
        for r in robots:
            if v_grid[r.index] != 0:
                df.values[r.index] = 2

        name2pos_ls = {x: [] for x in area_name_ls}
        for y, x in zip(*np.where(v_grid != 0)):
            pos = (int(x), int(y))
            name = str(arr[pos[1], pos[0]])
            name2pos_ls[name].append(pos)

        fig, ax = plt.subplots(figsize=(8, 8))
        # arrs = np.where(v_grid == 1)
        # min_y, max_y = arrs[0].min() - 1, arrs[0].max() + 1
        # min_x, max_x = arrs[1].min() - 1, arrs[1].max() + 1
        #
        # ax.set_xticks(np.arange(min_x, max_x, 1) - 0.5, minor=True)
        # ax.xaxis.set_ticks(np.arange(min_x, max_x, 1))
        # ax.set_xlim(min_x - 1, max_x + 1)
        # ax.set_xlabel('X - coordinate')
        #
        # ax.set_yticks(np.arange(min_y, max_y, 1) - 0.5, minor=True)
        # ax.yaxis.set_ticks(np.arange(min_y, max_y, 1))
        # ax.set_ylim(min_y - 1, max_y + 1)
        # ax.set_ylabel('Y - coordinate')
        ax.invert_yaxis()

        prefix_colors = ['#E0E0E0', '#FF0000', '#4a90e2']
        cycle_colors = cycle(['#f2c94c', '#a8e6cf', '#c4a3e1', '#8e7b9e', '#3b5a7e', '#7b4f2a', '#3f8239'])

        area_legend_elements = [
            Line2D([0], [0], label='You are here', marker='s', color='w', markerfacecolor=prefix_colors[1],
                   markersize=10)
        ]

        cmap_colors = prefix_colors.copy()
        for x, y in zip(cycle_colors, area_name_ls):
            select_pos_ls = random.sample(name2pos_ls[y], k=min(3, len(name2pos_ls[y])))
            if len(select_pos_ls) > 0 and y != SpecVar.COLLISION:
                area_legend_elements.append(
                    Line2D([0], [0],
                           label=f'{y}\n{'\n'.join([str(x) for x in select_pos_ls])}',
                           markerfacecolor=x,
                           marker='s', color='w', markersize=10)
                )
            cmap_colors.append(x)

        cmap = ListedColormap(cmap_colors)
        bounds = [x for x in range(cmap.N + 1)]
        norm = BoundaryNorm(bounds, cmap.N)

        if len(robots) > 0:
            robot_info = '\n'.join([f'<{robot.name}> {robot.pos}' for robot in robots])
            robot_legent_elements = [
                Line2D([0], [0], label=f'Robot\n{robot_info}', marker='s', color='w', markerfacecolor=prefix_colors[2],
                       markersize=10)
            ]
        else:
            robot_legent_elements = []

        ax.imshow(df.values, cmap=cmap, norm=norm)
        ax.set_title('Visual Map')
        ax.grid(True, which='minor', color='white')
        legend_elements = area_legend_elements + robot_legent_elements
        plt.legend(handles=legend_elements, loc='upper left', title='View Object', bbox_to_anchor=(1, 1))
        plt.axis('off')
        plt.tight_layout()

        buf = io.BytesIO()
        plt.savefig(buf, format='png')
        buf.seek(0)

        pixel = pixel or [800, 800]
        resized_image = Image.open(buf).resize(pixel)

        buf_resized = io.BytesIO()
        resized_image.save(buf_resized, format='PNG')
        buf_resized.seek(0)
        image_base64 = base64.b64encode(buf_resized.getvalue()).decode('utf-8')

        if show:
            plt.show()

        plt.close(fig)

        return image_base64


class PathFinder:

    @classmethod
    def walk_to(cls, walkable: NDArray[np.int64], src: Position, tgt: Position) -> List[Position]:
        cardinal = [[0, 1, 0], [1, 0, 1], [0, 1, 0]]
        return cls.path_to(g=walkable, cardinal=cardinal, src=src, tgt=tgt)

    @classmethod
    def sound_to(cls, transmissible: NDArray[np.int64], src: Position, tgt: Position) -> List[Position]:
        cardinal = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
        return cls.path_to(g=transmissible, cardinal=cardinal, src=src, tgt=tgt)

    @classmethod
    def path_to(cls, g: NDArray[np.int64], cardinal: List[List[int]], src: Position, tgt: Position) -> List[Position]:
        graph = tcod.path.CustomGraph(g.shape)
        graph.add_edges(edge_map=cardinal, cost=g)
        pf = tcod.path.Pathfinder(graph)
        pf.add_root((src[1], src[0]))
        rs = pf.path_to((tgt[1], tgt[0]))
        return [(int(x[1]), int(x[0])) for x in rs]


class LangfuseTrace(BaseModel):
    langfuse_config: dict = Field(default_factory=dict, description='langfuse配置')
    _handler: LangchainCallbackHandler | None = PrivateAttr(default=None)

    def langfuse_callback_handler(self):
        if self._handler is None:
            Langfuse(**self.langfuse_config)
            self._handler = CallbackHandler()
        return self._handler

    def set_langfuse_config(self, data: dict):
        self._handler = None
        self.langfuse_config = data


class LlmClient(BaseModel):
    api_key: str = Field(description='api key')
    base_url: str = Field(description='base url')
    model_name: str = Field(description='模型名称')
    model_kwargs: dict = Field(default_factory=dict, description='参数')

    @cached_property
    def llm(self) -> ChatOpenAI:
        return ChatOpenAI(
            openai_api_base=self.base_url,
            openai_api_key=self.api_key,
            model_name=self.model_name,
            model_kwargs=self.model_kwargs,
        )

    async def test(self, query: str) -> Tuple[bool, str]:
        try:
            await self.llm.ainvoke(query)
            return True, ''
        except Exception as e:
            return False, str(e)
