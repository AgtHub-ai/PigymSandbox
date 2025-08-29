import { BaseModel } from './base'
import { BasePageQueryDto } from './base'
import { ConfigType } from 'dayjs'

export type PageQuerySandboxDto = BasePageQueryDto & {
  /**
   * Desc，是否降序
   */
  desc?: boolean
  /**
   * Key，搜索关键字
   */
  key?: string
  /**
   * Order By，排序字段
   */
  order_by?: string

  profile_id?: string

  with_state?: boolean
}

export type BaseSandboxDto = {
  sandbox_id: string
}

export type GetSandboxDetailDto = BaseSandboxDto
export type DeleteSandboxDto = BaseSandboxDto
export type StartSandboxDto = BaseSandboxDto
export type PauseSandboxDto = BaseSandboxDto
export type ResetSandboxDto = BaseSandboxDto

export type ProfileModel = BaseModel & {
  profile_name: string
  file_key: string
  /**
   * 来源
   */
  map_source: string
  preview_key?: string
  preview_url?: string
  state?: SandboxState
}

export type PageQueryProfileDto = BasePageQueryDto & {
  /**
   * Key，搜索关键字
   */
  key?: string
}

export type CreateProfileDto = {
  profile_name: string
  file_key: string
  map_source: string
  preview_key?: string
}
export type UpdateProfileDto = {
  profile_name: string
  profile_id: string
  preview_key?: string
}
export type RemoveProfileDto = {
  profile_id: string
}
/**
 * SandboxModel
 */
export type SandboxModel = BaseModel & {
  // 是否运行过，0为未运行过
  elapsed: number
  /**
   * Begin At，开始运行时间
   */
  begin_at: number
  /**
   * File Key，文件路径
   */
  file_key: string
  /**
   * 来源
   */
  map_source: string
  preview_key?: string
  preview_url?: string
  /**
   * 沙盒运行状态
   */
  running_status: string
  /**
   * Sandbox Name，沙盒名称
   */
  sandbox_name: string
  /**
   * 状态信息
   */
  state: SandboxState

  timeout: number
}

/**
 * 状态信息
 *
 * SandboxState
 */
export type SandboxState = {
  /**
   * 沙盒素材信息
   */
  assets: MapAssets
  /**
   * 地图网格信息
   */
  grid: MapGrid
  /**
   * 初始化状态
   */
  state: MapState
}

/**
 * 沙盒素材信息
 *
 * MapAssets
 */
export type MapAssets = {
  /**
   * 地图配置
   */
  config: MapConfig
  /**
   * 沙盒素材明细
   */
  materials: Materials
  /**
   * Url，素材 base url
   */
  url: string
  [key: string]: any
}

/**
 * 地图配置
 *
 * MapConfig
 */
export type MapConfig = {
  /**
   * Collisionlayer，碰撞层图层名称
   */
  collisionLayer?: string
  /**
   * Key，地图素材 key 值
   */
  key?: string
  /**
   * Tileheight，网格元素高
   */
  tileHeight: number
  /**
   * Tilewidth，网格元素宽
   */
  tileWidth: number
}

/**
 * 沙盒素材明细
 *
 * Materials
 */
export type Materials = {
  /**
   * 智能体素材
   */
  agents: CharacterMaterial
  /**
   * 地图素材列表
   */
  map: MapMaterial
  /**
   * 玩家素材
   */
  players: CharacterMaterial
}

/**
 * 智能体素材
 *
 * CharacterMaterial
 *
 * 玩家素材
 */
export type CharacterMaterial = {
  /**
   * Files，素材列表
   */
  files: CharacterFile[]
  /**
   * Path，文件路径
   */
  path: string
}

/**
 * CharacterFile
 */
export type CharacterFile = {
  /**
   * Atlasurl，sprite.json 文件
   */
  atlasURL: string
  /**
   * Key，匹配素材key
   */
  key: string
  /**
   * Textureurl，文件
   */
  textureURL: string
  /**
   * Type，类型
   */
  type: string
}

/**
 * 地图素材列表
 *
 * MapMaterial
 */
export type MapMaterial = {
  /**
   * Files，文件信息列表
   */
  files: MapFile[]
  /**
   * Path，文件路径
   */
  path: string
}

/**
 * MapFile
 */
export type MapFile = {
  /**
   * Key，匹配素材key
   */
  key: string
  /**
   * Type，类型
   */
  type: string
  /**
   * Url，文件名称
   */
  url: string
}

/**
 * 地图网格信息
 *
 * MapGrid
 */
export type MapGrid = {
  /**
   * Areas，地区区域信息
   */
  areas: GridData[]
  /**
   * 碰撞区域
   */
  collision: GridData
}

/**
 * GridData
 *
 * 碰撞区域
 */
export type GridData = {
  /**
   * Grid，网格标记
   */
  grid: Array<number[]>
  /**
   * Name，网格名称
   */
  name?: string
}

/**
 * 初始化状态
 *
 * MapState
 */
export type MapState = {
  /**
   * 人物角色
   */
  characters: Characters
  /**
   * 地图来源
   */
  source: string
  /**
   * 世界状态
   */
  world: World
}

/**
 * 人物角色
 *
 * Characters
 */
export type Characters = {
  /**
   * Agents，智能体列表
   */
  agents: { [key: string]: SandboxAgent }
  /**
   * Players，玩家列表
   */
  players: { [key: string]: SandboxPlayer }
}

export type ThinkData = {
  /**
   * Action，动作
   */
  action: string
  /**
   * Thought，思考
   */
  thought: string
  /**
   * Memory，记忆
   */
  memory: string
  /**
   * Intent，意图
   */
  chang: string
  /**
   * Feedback，反馈
   */
  feedback: string
  /**
   * Observation，观察
   */
  observation: string

  display: string
}
export type SandboxCharacter = {
  direction?: string
  /**
   * Attrs，智能体属性
   */
  attrs: { [key: string]: any }
  /**
   * Name，智能体名称
   */
  name: string
  /**
   * Position，agent 位置
   */
  position: any[]
  /**
   * Sprite Id，精灵素材 id
   */
  sprite_id: string
}
/**
 * Agent
 */
export type SandboxAgent = SandboxCharacter & {
  /**
   * Agent Id，智能体 id
   */
  agent_id: string
  inspect?: ThinkData
}

/**
 * Player
 */
export type SandboxPlayer = SandboxCharacter & {}

/**
 * 世界状态
 *
 * World
 */
export type World = {
  /**
   * Begin，开始时间
   */
  begin?: number | null
  /**
   * Duration，已运行时长
   */
  duration: number
  /**
   * 世界环境
   */
  environment: Environment
  /**
   * Height，网格高度
   */
  height: number
  /**
   * Name，实例名称
   */
  name: string
  /**
   * Sandbox Id，沙盒ID
   */
  sandbox_id: number | string
  /**
   * Version，版本号
   */
  version: string
  /**
   * Width，网格宽度
   */
  width: number
}

/**
 * 世界环境
 *
 * Environment
 */
export type Environment = {
  /**
   * 时间段
   */
  time_of_day?: string
  /**
   * 当前天气
   */
  weather?: string
}

export type PageQueryCharacterSpriteMaterialDto = BasePageQueryDto & {
  order_by?: string
  desc?: boolean
  key?: string
}

export type CharacterSpriteMaterialModel = BaseModel & {
  portrait_key: string
  sprite_json_key: string
  sprite_name: string
  texture_key: string
  base_url: string
}
export type LLMConfig = {
  api_key: string
  base_url: string
  model_name: string
  model_kwargs?: Record<string, any> | string
}
export type AddSandboxCharacterDto = {
  /**
   * Character Name，智能体名称
   */
  character_name: string
  /**
   * Description，角色描述
   */
  description: string
  /**
   * Pos，初始位置
   */
  pos: string[]
  /**
   * Sandbox Id，沙盒ID
   */
  sandbox_id: number | string
  /**
   * Sprite Id，精灵素材ID
   */
  sprite_id: number | string
  memory: string
  llm?: LLMConfig
  attrs?: Record<string, any>
}

export type SandboxCharacterModel = BaseModel & {
  character_name: string
  character_type: string
  description: string
  enable: boolean
  init_attrs: Record<string, any>
  sandbox_id: string
  memory: string
  init_direction: string
  llm: LLMConfig
  init_pos: number[]
  attrs: Record<string, any>
  sprite_id: string
}

export type RemoveSandboxCharacterDto = {
  character_id: string
}
export type UpdateSandboxCharacterDto = {
  /**
   * Character Id，智能体ID
   */
  character_id: string
  /**
   * Character Name，智能体名称
   */
  character_name?: string
  /**
   * Description，角色描述
   */
  description?: string
  /**
   * 对象朝向
   */
  direction?: string
  /**
   * Pos，初始位置
   */
  pos?: number[]
}
export type PageQueryCharacterAgentDto = BasePageQueryDto & {
  sandbox_id: string
  order_by?: string
  desc?: boolean
  key?: string
}

export type GetAgentFovDto = {
  /**
   * Character Id，智能体ID
   */
  character_id: number | string
  /**
   * Pixel，渲染图片像素大小
   */
  pixel?: number[]
  /**
   * Render，是否渲染成图片
   */
  render?: boolean
}

export type AgentFovModel = {
  /**
   * Image，PNG 图片 base64 数据
   */
  image?: string
  /**
   * Pos，可视化区域点列表
   */
  pos: Array<string[]>
}

export type GetAgentDetailDto = {
  character_id: string
}

export type LLMTestModel = {
  status: boolean
  error: string
}

export type ActItemModel = BaseModel & {
  description: string
  enable?: boolean
  init_state: { [key: string]: any }
  state: { [key: string]: any }
  irtype: string
  item_name: string
  llm?: LLMConfig
  permitted?: string[]
  region: Array<number[]>
  rules: string
  sandbox_id: string
}

export type BaseActItemDto = {
  id?: string
  description: string
  enable?: boolean
  init_state: { [key: string]: any }
  irtype: string
  item_name: string
  llm?: LLMConfig
  permitted?: string[]
  region: Array<string[]>
  rules: string
  sandbox_id: string
}
export type PageQueryActItemDto = BasePageQueryDto & {
  sandbox_id: string
  key?: string
  order_by?: string
  desc?: boolean
}

export type CreateActItemDto = BaseActItemDto
export type UpdateActItemDto = BaseActItemDto & {
  actitem_id: string
}

export type RemoveActItemDto = {
  actitem_id: string
}

export type SandboxReportModel = BaseModel & {
  /**
   * Content，报告内容
   */
  content: string
  /**
   * Detail，运行状态描述
   */
  detail: string
  /**
   * 报告生成状态
   */
  gen_status: string

  /**
   * Report Name，报告名称
   */
  report_name: string
  /**
   * Sandbox Id，沙盒ID
   */
  sandbox_id: number
}

export type CreateSandboxReportDto = {
  sandbox_id: string
  report_name: string
}

export type GetSandboxReportDetailDto = {
  report_id: string
}

export type DeleteSandboxReportDto = {
  report_id: string
}

export type PageQuerySandboxReportDto = BasePageQueryDto & {
  sandbox_id: string
  key?: string
  order_by?: string
  desc?: boolean
}

export type ReportStep = {
  raw: string
  value: string
  id: string
}

export type ConversationMessageModel = {
  id?: string
  role: string
  content: string
  create_at: string | ConfigType
  done: boolean
}

export type ConversationModel = BaseModel & {
  chatconv_name: string
  character_id: string
  messages?: ConversationMessageModel[]
}
export type BaseConversationDto = {
  id?: string
  chatconv_name: string
  character_id: string
}

export type CreateConversationDto = BaseConversationDto
export type RemoveConversationDto = {
  chatconv_id: string
}
export type GetConversationDetailDto = {
  chatconv_id: string
} & BaseConversationQueryDto

export type SendMessageDto = {
  chatconv_id: string
  query: string
  stream?: boolean
}

export type BaseConversationQueryDto = {
  with_messages?: boolean
}

export type PageQueryConversationDto = BasePageQueryDto &
  BaseConversationQueryDto & {
    key?: string
    character_id: string
  }
