from app.schemas.actitem import ActItemCreateBody
from app.schemas.character import CharacterAddAgentBody, CharacterAddPlayerBody
from app.schemas.common import Example, ExampleSet
from app.schemas.const import ItemRunType, MapSource
from app.schemas.profile import ProfileCreateBody
from app.schemas.sandbox import SandboxCreateBody

profile_create_examples = ExampleSet(
    [
        Example(
            title='tiled例子1',
            description='tiled地图数据',
            data=ProfileCreateBody(
                profile_name='test',
                file_key='pigym/origin/h4hu9304943fb12b35f5f2681803c7c73ecd3.zip',
                map_source=MapSource.TILED
            )
        )
    ]
).to_dict()

sandbox_create_example = ExampleSet(
    [
        Example(
            title='tiled例子1',
            description='tiled地图数据',
            data=SandboxCreateBody(
                name='test',
                profile_id=7355894529484103680,
            )
        ),
        Example(
            title='tiled例子2',
            description='tiled地图数据',
            data=SandboxCreateBody(
                name='test',
                profile_id=7355894529484103680,
            )
        )
    ]
).to_dict()

character_add_agent_example = ExampleSet(
    [
        Example(
            title='测试',
            description='测试',
            data=CharacterAddAgentBody(
                sprite_id='7336345023626272768',
                sandbox_id='7336343752400371712',
                description='这是agent',
                memory='随便记忆',
                character_name='lzx',
                pos=(1, 1)
            )

        )
    ]
).to_dict()

character_add_player_example = ExampleSet(
    [
        Example(
            title='测试',
            description='测试',
            data=CharacterAddPlayerBody(
                sprite_id='7336345511497379840',
                sandbox_id='7336343752400371712',
                character_name='hang',
                pos=(1, 1)
            )

        )
    ]
).to_dict()

actitem_create_example = ExampleSet(
    [
        Example(
            title='小地图测试（充电桩）',
            description='小地图测试',
            data=ActItemCreateBody(
                sandbox_id='7349341355513266176',
                item_name='Charging',
                region=[[19, 37]],
                description='充电让实体恢复电量',
                init_state={},
                permitted=['coins', 'battery'],
                irtype=ItemRunType.Text,
                rules="""
1. 当有实体需要进行充电时候，你需要把这个实体属性中的 battery 变成 200，代表充满电
2. 实体充电时候需要将属性中的 coins 减 1 代表每次充电需要消耗 1 个金币
3. 当属性中没有 battery 和 coins 时候需要提醒实体
4. 金币不足时候不允许充电
5. 其他不相关属性不要修改
6. 当有实体成功充电后，自身 state 属性的 count 值需要加1，代表已经充过多少次
                """
            )
        ),
        Example(
            title='小地图测试（充金币）',
            description='小地图测试',
            data=ActItemCreateBody(
                sandbox_id='7349341355513266176',
                item_name='GetCoins',
                region=[[29, 13], [28, 17], [33, 17], [41, 43], [37, 45], [46, 44]],
                description='让实体获取金币',
                init_state={'amount': 5},
                permitted=['coins'],
                irtype=ItemRunType.Text,
                rules="""
1. 当有实体需要进行金币充值时候，你需要把这个实体属性中的 coins的值加1
2. 当有实体成功充电后，自身 state 属性的 amount 值需要减1，代表自身金币数量给予了对应的实体
3. 当自身的属性 amount 少于 0 时候代表不能给实体充值
                """
            )
        ),
        Example(
            title='小地图测试（路牌）',
            description='小地图测试',
            data=ActItemCreateBody(
                sandbox_id='7349341355513266176',
                item_name='Sign',
                region=[[31, 29], [5, 16], [45, 4], [42, 30], [6, 45]],
                description='路牌可以获取地图位置相关信息',
                init_state={},
                permitted=[],
                irtype=ItemRunType.Text,
                rules="""
1. 你可以告诉别人在 (25, 16) 和 (42, 36) 的位置附近有充值金币的地方
2. 你可以告诉别人在 (19, 41) 的位置附近可以找到充电桩
                """
            )
        ),
        Example(
            title='小地图测试（多金币）',
            description='function 类型',
            data=ActItemCreateBody(
                sandbox_id='7349341355513266176',
                item_name='GetMoreCoins',
                region=[[29, 47]],
                description='让实体获取多个金币',
                init_state={'count': 0, 'remain': 5},
                permitted=['coins'],
                irtype=ItemRunType.FUNCTION,
                rules="""
def get_more_coins(n: int, ctx):
    \"\"\"获取金币.
    Args: 
        n: 获取的金币数量.
    \"\"\"

    state = ctx['state']
    attrs = ctx['attrs']
    
    if state['remain'] < n:
        return f'当前金币不足 {n} 个'
    
    n = 1
    attrs['coins'] += n
    state['count'] += 1
    state['remain'] -= n

    return f'成功充值了 {n} 个金币'
            """
            )
        )
    ]
).to_dict()
