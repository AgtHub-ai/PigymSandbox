-- Table actitem
CREATE TABLE actitem (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	sandbox_id BIGINT UNSIGNED NOT NULL COMMENT '沙盒ID' DEFAULT '0',
	region JSON COMMENT '可用区域',
	enable BOOL NOT NULL COMMENT '是否启用' DEFAULT '0',
	item_name VARCHAR(128) NOT NULL COMMENT '名称' DEFAULT '',
	irtype VARCHAR(128) NOT NULL COMMENT '物品运行逻辑类型' DEFAULT '',
	description TEXT COMMENT '功能描述',
	init_state JSON COMMENT '物品初始状态',
	permitted JSON COMMENT '仅修改交互对象的属性',
	rules TEXT COMMENT '物品处理逻辑描述',
	llm JSON COMMENT '模型配置',
	PRIMARY KEY (id)
)COMMENT='物品交互表';

-- Index on actitem
CREATE INDEX ix_actitem_sandbox_id ON actitem (sandbox_id);

-- Table character
CREATE TABLE `character` (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	sandbox_id BIGINT UNSIGNED NOT NULL COMMENT '沙盒ID' DEFAULT '0',
	sprite_id BIGINT UNSIGNED NOT NULL COMMENT '精灵素材ID' DEFAULT '0',
	character_name VARCHAR(128) NOT NULL COMMENT '角色描述' DEFAULT '',
	character_type VARCHAR(128) NOT NULL COMMENT '角色类型' DEFAULT '',
	description TEXT COMMENT '角色描述',
	memory TEXT COMMENT '记忆描述',
	enable BOOL NOT NULL COMMENT '是否启用' DEFAULT '0',
	init_pos JSON COMMENT '初始位置坐标',
	init_direction VARCHAR(32) NOT NULL COMMENT '初始化朝向' DEFAULT '',
	init_attrs JSON COMMENT '初始化属性',
	llm JSON COMMENT '模型配置',
	PRIMARY KEY (id)
)COMMENT='角色表';

-- Index on character
CREATE INDEX ix_character_sprite_id ON `character` (sprite_id);

-- Index on character
CREATE INDEX ix_character_sandbox_id ON `character` (sandbox_id);

-- Table chatconv
CREATE TABLE chatconv (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	chatconv_name VARCHAR(128) NOT NULL COMMENT '会话名称' DEFAULT '',
	character_id BIGINT UNSIGNED NOT NULL COMMENT '角色ID' DEFAULT '0',
	PRIMARY KEY (id)
)COMMENT='会话记录表';

-- Index on chatconv
CREATE INDEX ix_chatconv_character_id ON chatconv (character_id);

-- Table frame
CREATE TABLE frame (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	sandbox_id BIGINT UNSIGNED NOT NULL COMMENT '沙盒ID' DEFAULT '0',
	simulator_time DECIMAL(20, 3) NOT NULL COMMENT '开始运行时间' DEFAULT '0.0',
	frame JSON COMMENT '状态信息',
	PRIMARY KEY (id)
)COMMENT='状态帧表';

-- Index on frame
CREATE INDEX ix_frame_sandbox_id ON frame (sandbox_id);

-- Table profile
CREATE TABLE profile (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	profile_name VARCHAR(128) NOT NULL COMMENT '角色描述' DEFAULT '',
	map_source VARCHAR(128) NOT NULL COMMENT '地图类型来源' DEFAULT '',
	file_key VARCHAR(1024) NOT NULL COMMENT '原始地图文件压缩包路径' DEFAULT '',
	preview_key VARCHAR(1024) NOT NULL COMMENT '预览图文件路径' DEFAULT '',
	PRIMARY KEY (id)
)COMMENT='档案记录信息';

-- Table report
CREATE TABLE report (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	report_name VARCHAR(128) NOT NULL COMMENT '报告名称' DEFAULT '',
	sandbox_id BIGINT UNSIGNED NOT NULL COMMENT '沙盒ID' DEFAULT '0',
	gen_status VARCHAR(128) NOT NULL COMMENT '报告生成状态' DEFAULT '',
	detail VARCHAR(512) NOT NULL COMMENT '运行状态描述' DEFAULT '',
	content TEXT COMMENT '报告内容',
	PRIMARY KEY (id)
)COMMENT='沙盒运行报告';

-- Index on report
CREATE INDEX ix_report_sandbox_id ON report (sandbox_id);

-- Table sandbox
CREATE TABLE sandbox (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	profile_id BIGINT UNSIGNED NOT NULL COMMENT '沙盒ID' DEFAULT '0',
	sandbox_name VARCHAR(128) NOT NULL COMMENT '沙盒名称' DEFAULT '',
	preview_key VARCHAR(1024) NOT NULL COMMENT '预览图文件路径' DEFAULT '',
	begin_at DECIMAL(20, 3) NOT NULL COMMENT '开始运行时间' DEFAULT '0.0',
	timeout INTEGER UNSIGNED NOT NULL COMMENT '运行超时时间' DEFAULT '0',
	running_status VARCHAR(128) NOT NULL COMMENT '沙盒运行状态' DEFAULT '',
	detail VARCHAR(256) NOT NULL COMMENT '描述信息' DEFAULT '',
	PRIMARY KEY (id)
)COMMENT='沙盒实例表';

-- Index on sandbox
CREATE INDEX ix_sandbox_profile_id ON sandbox (profile_id);

-- Table sprite
CREATE TABLE sprite (
	create_at INTEGER UNSIGNED NOT NULL COMMENT '创建时间' DEFAULT '0',
	create_by BIGINT UNSIGNED NOT NULL COMMENT '创建人ID' DEFAULT '0',
	update_at INTEGER UNSIGNED NOT NULL COMMENT '更新时间' DEFAULT '0',
	update_by BIGINT UNSIGNED NOT NULL COMMENT '更新人ID' DEFAULT '0',
	delete_at INTEGER UNSIGNED NOT NULL COMMENT '删除时间' DEFAULT '0',
	delete_by BIGINT UNSIGNED NOT NULL COMMENT '删除人ID' DEFAULT '0',
	id BIGINT UNSIGNED NOT NULL COMMENT '主键ID',
	sprite_name VARCHAR(128) NOT NULL COMMENT '素材名称' DEFAULT '',
	sprite_json_key VARCHAR(1024) NOT NULL COMMENT 'sprite.json 文件' DEFAULT '',
	portrait_key VARCHAR(1024) NOT NULL COMMENT '头像素材' DEFAULT '',
	texture_key VARCHAR(1024) NOT NULL COMMENT '动态素材' DEFAULT '',
	PRIMARY KEY (id)
)COMMENT='精灵素材表';