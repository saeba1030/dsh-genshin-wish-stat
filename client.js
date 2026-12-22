window.__ModuleLoader__.load({
  id: '@local/genshin-wish-stats',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useId, useMemo, useRef, useState } = React
    const NS = 'genshin-wish-stats'
    const PANEL_ID = 'genshin-wish-stats'
    const API = 'genshin-wish-stats/api/'
    const MODAL_TITLE_ID = 'gws-manage-title'

    const ZH = {
      'nav.label': '祈愿统计',
      'common.loading': '正在读取…',
      'common.retry': '重试',
      'common.dismiss': '关闭提示',
      'common.close': '关闭',
      'actions.refresh': '同步官方数据',
      'actions.syncing': '正在同步…',
      'actions.connect': '连接记录',
      'actions.manage': '管理数据',
      'demo.badge': '演示数据',
      'demo.banner': '这是用于预览界面的演示数据，不是你的真实官方抽卡记录。',
      'demo.exit': '退出演示',
      'demo.loading': '正在加载演示数据…',
      'demo.start': '查看演示数据',
      'demo.pill': '演示数据 · 非真实记录',
      'header.title': '祈愿统计',
      'header.subtitle': '只读取米哈游官方祈愿历史接口，在本机完成归档与分析。',
      'header.privacy': '官方数据 · 仅在本机',
      'region.cn': '国服',
      'region.os': '国际服',
      'account.uid': 'UID {uid}',
      'account.syncedAt': '上次同步 {time}',
      'account.neverSynced': '尚未完成同步',
      'account.switch': '切换账号',
      'account.syncOther': '同步 UID {uid}',
      'account.syncBindingHint': '本机保存的官方链接属于 UID {uid}。点「同步 UID {uid}」会切换并更新那个账号；要更新当前账号，请先在游戏中切到它并重新连接官方链接。',
      'account.syncUnknown': '保存的官方链接对应的账号不在本机归档中；同步会重新读取该账号。',
      'account.unboundHint': '尚未用这条官方链接完成首次同步；点「同步官方数据」后会识别账号。',
      'job.runningTitle': '正在从官方接口同步',
      'job.starting': '正在准备连接官方接口…',
      'job.fetching': '正在读取{pool}第 {page} 页 · 已读取 {fetched} 条',
      'job.rateLimited': '官方接口限流，约 {seconds} 秒后重试…',
      'job.typeDone': '已完成 {done}/{total} 类卡池，继续读取…',
      'job.finishing': '正在整理并归档记录…',
      'job.typesProgress': '{done}/{total} 类',
      'job.doneTitle': '同步完成',
      'job.doneBody': '官方接口返回 {fetched} 条，新增归档 {added} 条，本机共 {total} 条。',
      'job.doneEmpty': '官方接口这次没有返回可查询的祈愿记录。若刚抽过卡，请稍等片刻再刷新。',
      'job.errorTitle': '同步失败',
      'job.warningCount': '有 {n} 条提示，可能有个别卡池未返回。',
      'kpi.total': '总抽数',
      'kpi.totalSub': '本机归档的官方记录',
      'kpi.five': '五星',
      'kpi.fiveSub': '出金率 {rate}',
      'kpi.four': '四星',
      'kpi.fourSub': '四星率 {rate}',
      'kpi.avg': '平均出金',
      'kpi.avgSub': '{n} 次精确间隔的平均抽数',
      'kpi.avgNone': '记录中还没有可确定的完整出金间隔',
      'pools.title': '卡池保底',
      'pools.subtitle': '按共享保底的卡池合并计算；当前垫抽含最近一次五星之后的所有祈愿。',
      'pools.pityCaption': '当前垫抽',
      'pools.lowerBound': '至少已垫 {n} 抽 · 官方历史可能不完整',
      'pools.remaining': '距 {cap} 抽保底还差 {remaining} 抽',
      'pools.progressAria': '{pool}五星保底进度：{pity} / {cap} 抽',
      'pools.counts': '{five} 个五星 · {four} 个四星 · 共 {total} 抽',
      'pools.lastFiveLabel': '最近五星',
      'pools.pullsAtLeast': '至少 {n} 抽',
      'pools.characterHint': '角色活动祈愿与角色活动祈愿-2 共享保底',
      'pools.characterSplit': '当期 UP {up} · 常驻角色 {standard}',
      'pools.weaponSplit': '当期 UP {up} · 常驻武器 {standard}',
      'pools.noviceHint': '新手祈愿最多可祈愿 20 次',
      'pool.character': '角色活动',
      'pool.weapon': '武器活动',
      'pool.standard': '常驻祈愿',
      'pool.novice': '新手祈愿',
      'pool.chronicled': '集录祈愿',
      'pool.other': '其他卡池',
      'five.title': '五星记录',
      'five.subtitle': '按官方返回的祈愿类型筛选。这里每项显示的是与同池上一个五星之间的抽数；角色活动与武器活动的 UP 累计抽数见上方对应分栏。',
      'five.filterLabel': '筛选五星记录卡池',
      'five.filterAll': '全部卡池',
      'five.distributionTitle': '出金抽数分布',
      'five.distributionSub': '仅统计能确定上一次五星的间隔。',
      'five.intervalCount': '精确间隔 {n} 次',
      'five.distributionAria': '出金抽数分布图，共 {n} 次精确间隔',
      'five.bucketAria': '{from} 到 {to} 抽：{count} 次',
      'five.distributionEmpty': '暂时没有可计算的出金间隔；继续同步或连接更早的记录后再看。',
      'five.listTitle': '五星明细',
      'five.pulls': '{n} 抽',
      'five.pullsAtLeast': '≥ {n} 抽',
      'five.lowerBoundHint': '记录中最早的一次五星：官方可查范围内为 {n} 抽，实际花费可能更多。',
      'five.empty': '这个卡池暂时没有五星记录。',
      'five.itemCharacter': '角色',
      'five.itemWeapon': '武器',
      'five.itemOther': '物品',
      'five.kindFeatured': '当期 UP',
      'five.kindStandard': '常驻角色',
      'five.kindStandardWeapon': '常驻武器',
      'characterFive.title': '角色活动五星角色',
      'characterFive.subtitle': '按时间倒序，最新的排在最前。UP 栏按距离上一个 UP 角色的抽数统计；常驻栏按距离上一个五星的抽数统计。',
      'characterFive.featured': '当期 UP',
      'characterFive.standard': '常驻池角色',
      'characterFive.featuredNote': '在角色活动祈愿中，非标准池五星角色只可能是当期概率提升角色；抽数从上一个 UP 角色之后开始累计，中间抽到的常驻五星也计入。',
      'characterFive.standardNote': '标准池五星角色。梦见月瑞希、提纳里、迪希雅、刻晴在其首发活动祈愿期间仍归入当期 UP。',
      'characterFive.count': '{n} 位',
      'characterFive.emptyFeatured': '角色活动祈愿里还没有当期 UP 的五星角色。',
      'characterFive.emptyStandard': '角色活动祈愿里还没有常驻池五星角色。',
      'characterFive.avgPity': '角色活动平均出金',
      'characterFive.avgPitySub': '计入 {n} 次相邻五星间隔',
      'characterFive.avgUp': '平均 UP 抽数',
      'characterFive.avgUpSub': '计入 {n} 次完整 UP 周期',
      'characterFive.noFiveIntervals': '暂无可确认的五星间隔',
      'characterFive.noUpIntervals': '暂无可确认的完整 UP 周期',
      'characterFive.upCostCaption': '距上次 UP',
      'characterFive.fiveCostCaption': '距上次五星',
      'characterFive.pullUnit': '抽',
      'characterFive.pullUnitOne': '抽',
      'characterFive.used': '距上次五星用了 {n} 抽',
      'characterFive.usedOne': '距上次五星用了 {n} 抽',
      'characterFive.usedAtLeast': '≥ {n} 抽（距上次五星）',
      'characterFive.usedAtLeastOne': '≥ {n} 抽（距上次五星）',
      'characterFive.upUsed': '距上次 UP 用了 {n} 抽',
      'characterFive.upUsedOne': '距上次 UP 用了 {n} 抽',
      'characterFive.upUsedAtLeast': '≥ {n} 抽（距上次 UP）',
      'characterFive.upUsedAtLeastOne': '≥ {n} 抽（距上次 UP）',
      'weaponFive.title': '武器活动五星武器',
      'weaponFive.subtitle': '按时间倒序，最新的排在最前。UP 栏按距离上一个 UP 武器的抽数统计；常驻栏按距离上一个五星的抽数统计。',
      'weaponFive.featured': '当期 UP',
      'weaponFive.standard': '常驻池武器',
      'weaponFive.featuredNote': '武器活动祈愿中的当期概率提升武器；抽数从上一个 UP 武器之后开始累计，中间抽到的常驻五星武器也计入。',
      'weaponFive.standardNote': '标准池五星武器。部分常驻武器历史上也曾作为武器活动祈愿的当期 UP 出现；插件按内置卡池记录将对应时间归入当期 UP。',
      'weaponFive.count': '{n} 把',
      'weaponFive.emptyFeatured': '武器活动祈愿里还没有当期 UP 的五星武器。',
      'weaponFive.emptyStandard': '武器活动祈愿里还没有常驻池五星武器。',
      'weaponFive.avgPity': '武器活动平均出金',
      'weaponFive.avgUp': '平均 UP 抽数',
      'notes.title': '数据与计算口径',
      'notes.official': '数据来源：米哈游官方祈愿历史接口 getGachaLog（国服与国际服各自的官方域名）。',
      'notes.retention': '官方只提供近期的祈愿记录；本插件会把每次成功同步的结果留在本机，因此这里可能包含官方当前已不再返回的、更早的官方记录。',
      'notes.lowerBound': '尚无五星时的垫抽，以及记录中最早的一次五星，其抽数只能确定下限，界面会以「≥」标示；其余间隔按相邻五星计算。',
      'notes.noThirdParty': '不调用第三方抽卡统计服务，不加载远程脚本、图片或统计代码，也不会把抽卡数据发给模型。',
      'footer.disclaimer': '本插件不是米哈游或 HoYoverse 的官方产品。',
      'onboarding.title': '连接你的祈愿记录',
      'onboarding.subtitle': '三步完成：读取官方数据，并在本机保存与统计。',
      'onboarding.step1Title': '在游戏里打开历史',
      'onboarding.step1Body': '进入《原神》→ 祈愿 → 历史记录，确认是你要查看的账号，并等列表加载完成。',
      'onboarding.step2Title': '让本插件读取官方记录',
      'onboarding.step2Body': '点「从本机游戏日志查找」，或粘贴官方祈愿记录链接。',
      'onboarding.step3Title': '本机统计，本机保存',
      'onboarding.step3Body': '插件只直接请求米哈游官方接口，结果写入 DSH 的本机归档。',
      'onboarding.securityTitle': '隐私边界',
      'onboarding.security1': '只访问官方接口，不调用任何第三方抽卡统计服务。',
      'onboarding.security2': '祈愿链接里的 authkey 默认隐藏，只保存在 DSH 本机凭据库，不会出现在日志或接口响应里。',
      'onboarding.security3': '界面不加载远程图片、脚本或统计代码。',
      'onboarding.demoPrompt': '还没有可用的官方链接？',
      'onboarding.demoNote': '演示数据仅用于预览界面，不代表任何账号的真实结果。',
      'onboarding.step2BodyNoAuto': '当前环境无法自动查找本机游戏日志，请粘贴官方祈愿记录链接。',
      'connect.discover': '从本机游戏日志查找',
      'connect.discovering': '正在查找并验证…',
      'connect.discoverNote': '读取本机原神日志及其自有 webCaches，找到链接后会立即向官方接口验证。',
      'connect.noAuto': '当前环境不支持自动查找本机游戏日志，请粘贴官方链接。',
      'connect.or': '或者',
      'connect.pasteLabel': '官方祈愿记录链接',
      'connect.placeholder': '粘贴官方祈愿记录链接（含 authkey）',
      'connect.show': '显示',
      'connect.hide': '隐藏',
      'connect.connect': '连接并同步',
      'connect.connecting': '正在验证官方链接…',
      'connect.privacy': '链接只会发送给米哈游官方接口，不会发给任何第三方地址。',
      'connect.helpTitle': '如何获取官方链接？',
      'connect.help1': 'Windows 本机：在游戏内打开「祈愿 → 历史记录」并等列表加载出来，回到这里点「从本机游戏日志查找」。',
      'connect.help2': '自动查找不到时：从官方祈愿历史页面或官方 getGachaLog 请求中取得完整链接（包含 authkey 和 region），再粘贴到下方。',
      'connect.help3': 'authkey 是临时读取凭证。只把它交给本插件的本地凭据库，不要发到聊天、截图或第三方网站。',
      'manage.title': '连接与本地数据',
      'manage.subtitle': '更换官方链接、清除凭证或删除本机归档。',
      'manage.connectTitle': '连接官方记录',
      'manage.credentialTitle': '官方读取凭证',
      'manage.credentialReady': '已在本机保存官方读取凭证，凭证内容不会显示在页面里。',
      'manage.credentialMissing': '当前没有保存官方读取凭证。',
      'manage.disconnect': '断开并清除凭证',
      'manage.disconnectConfirm': '清除已保存的祈愿链接凭证？本地归档会保留，可稍后用新链接继续同步。',
      'manage.archiveTitle': '本机归档',
      'manage.currentAccount': '当前账号',
      'manage.deleteAccount': '删除当前账号的本地归档',
      'manage.deleteAccountConfirm': '删除当前账号的本机抽卡归档？此操作不可撤销；如果链接仍然有效，下次同步会重新获取官方当前仍提供的记录。',
      'manage.noArchive': '当前没有可删除的本地归档。',
      'error.empty-link': '请粘贴官方祈愿记录链接。',
      'error.invalid-link': '这不是有效的官方链接，请复制完整的链接。',
      'error.non-official-link': '只接受米哈游或 HoYoverse 官方域名的链接。',
      'error.missing-authkey': '链接里没有 authkey，请重新复制完整的官方链接。',
      'error.unknown-region': '无法从链接判断服务器，请确认它来自官方祈愿历史页面。',
      'error.auth-invalid': '官方读取凭证无效或已过期。请重新打开游戏内的祈愿历史记录，再连接一次。',
      'error.rate-limited': '官方接口暂时限流，请稍后再试。',
      'error.official-error': '官方接口返回了错误（代码 {retcode}）。',
      'error.network-error': '无法连接米哈游官方接口，请检查网络后重试。',
      'error.timeout': '官方接口响应超时，请稍后重试。',
      'error.http-error': '官方接口返回了 HTTP 错误（{status}）。',
      'error.invalid-response': '官方接口返回了无法识别的数据。',
      'error.storage-unavailable': '无法读写本机归档目录，请检查 DSH 数据目录权限。',
      'error.busy': '正在同步或验证，请稍候。',
      'error.no-credential': '还没有连接官方祈愿记录，请先粘贴链接或在本机查找。',
      'error.discover-unsupported': '仅 Windows 版桌面环境支持自动查找，请改用粘贴链接。',
      'error.discover-not-found': '没有在本机游戏日志里找到祈愿记录链接。请先在游戏内打开「祈愿 → 历史记录」，等列表加载后再试。',
      'error.discover-expired': '找到的官方链接已过期，请在游戏内重新打开祈愿历史记录后再试。',
      'error.csrf': '页面状态已更新，请再试一次。',
      'error.client-network': '无法连接本机的插件服务，请确认 DSH 仍在运行。',
      'error.invalid-request': '请求无效，请重试。',
      'error.payload-too-large': '粘贴的内容过长，请只复制官方链接。',
      'error.account-not-found': '没有找到这个账号的本机归档。',
      'error.not-found': '没有找到对应的本机接口。',
      'error.unknown': '出现未知错误，请重试。',
    }

    const EN = {
      'nav.label': 'Wish stats',
      'common.loading': 'Loading…',
      'common.retry': 'Retry',
      'common.dismiss': 'Dismiss',
      'common.close': 'Close',
      'actions.refresh': 'Sync official data',
      'actions.syncing': 'Syncing…',
      'actions.connect': 'Connect history',
      'actions.manage': 'Manage data',
      'demo.badge': 'Demo data',
      'demo.banner': 'This is sample data for previewing the interface, not your real official wish history.',
      'demo.exit': 'Exit demo',
      'demo.loading': 'Loading demo data…',
      'demo.start': 'View demo data',
      'demo.pill': 'Sample data · Not real wishes',
      'header.title': 'Wish stats',
      'header.subtitle': 'Reads only the official miHoYo wish-history API and keeps archiving and analysis on this device.',
      'header.privacy': 'Official data · Local only',
      'region.cn': 'China server',
      'region.os': 'Global server',
      'account.uid': 'UID {uid}',
      'account.syncedAt': 'Last synced {time}',
      'account.neverSynced': 'Not synced yet',
      'account.switch': 'Switch account',
      'account.syncOther': 'Sync UID {uid}',
      'account.syncBindingHint': 'The saved official link belongs to UID {uid}. “Sync UID {uid}” switches to and updates that account; to update the current account, switch to it in the game and reconnect the official link first.',
      'account.syncUnknown': 'The account for the saved official link is not in the local archive; syncing will read it again.',
      'account.unboundHint': 'This official link has not completed its first sync yet; sync once to identify the account.',
      'job.runningTitle': 'Syncing from the official API',
      'job.starting': 'Preparing the official connection…',
      'job.fetching': 'Reading {pool} page {page} · {fetched} rows so far',
      'job.rateLimited': 'The official API is rate-limiting requests; retrying in about {seconds}s…',
      'job.typeDone': 'Finished {done}/{total} banner types, continuing…',
      'job.finishing': 'Organizing and archiving rows…',
      'job.typesProgress': '{done}/{total} types',
      'job.doneTitle': 'Sync complete',
      'job.doneBody': 'The official API returned {fetched} rows, {added} were newly archived, and {total} are stored locally.',
      'job.doneEmpty': 'The official API returned no available wish history this time. If you just wished, wait a moment and sync again.',
      'job.errorTitle': 'Sync failed',
      'job.warningCount': '{n} notices — some banner types may not have returned.',
      'kpi.total': 'Total wishes',
      'kpi.totalSub': 'Official rows archived on this device',
      'kpi.five': '5-star',
      'kpi.fiveSub': 'Rate {rate}',
      'kpi.four': '4-star',
      'kpi.fourSub': 'Rate {rate}',
      'kpi.avg': 'Average 5-star',
      'kpi.avgSub': 'Average over {n} exact intervals',
      'kpi.avgNone': 'No complete 5-star interval is known yet',
      'pools.title': 'Banner pity',
      'pools.subtitle': 'Banners that share pity are combined. Current pity counts every wish since the latest 5-star.',
      'pools.pityCaption': 'Current pity',
      'pools.lowerBound': 'At least {n} wishes · official history may be incomplete',
      'pools.remaining': '{remaining} wishes until hard pity at {cap}',
      'pools.progressAria': '{pool} 5-star pity progress: {pity} / {cap} wishes',
      'pools.counts': 'Wishes {total} · 5-star {five} · 4-star {four}',
      'pools.lastFiveLabel': 'Latest 5-star',
      'pools.pullsAtLeast': 'at least {n} wishes',
      'pools.characterHint': 'Character Event Wish and Character Event Wish-2 share pity',
      'pools.characterSplit': 'Featured UP {up} · standard {standard}',
      'pools.weaponSplit': 'Featured UP {up} · standard weapons {standard}',
      'pools.noviceHint': 'Beginner Wish allows up to 20 wishes',
      'pool.character': 'Character Event',
      'pool.weapon': 'Weapon Event',
      'pool.standard': 'Standard',
      'pool.novice': 'Beginner',
      'pool.chronicled': 'Chronicled',
      'pool.other': 'Other banners',
      'five.title': '5-star history',
      'five.subtitle': 'Filter by the wish type returned by the official API. Each cost here is measured from the previous 5-star in the same pool; cumulative UP costs for Character Event and Weapon Event are above in their split sections.',
      'five.filterLabel': 'Filter 5-star history by banner',
      'five.filterAll': 'All banners',
      'five.distributionTitle': '5-star pull distribution',
      'five.distributionSub': 'Only intervals whose previous 5-star is known are counted.',
      'five.intervalCount': 'Exact intervals: {n}',
      'five.distributionAria': '5-star pull distribution chart with {n} exact intervals',
      'five.bucketAria': 'Wishes {from}–{to}: {count} times',
      'five.distributionEmpty': 'No computable 5-star interval yet. Sync again or connect a history with more rows.',
      'five.listTitle': '5-star details',
      'five.pulls': '{n} wishes',
      'five.pullsAtLeast': '≥ {n} wishes',
      'five.lowerBoundHint': 'The earliest 5-star in the available history took {n} wishes within the official window; the real cost may be higher.',
      'five.empty': 'No 5-star records for this banner yet.',
      'five.itemCharacter': 'Character',
      'five.itemWeapon': 'Weapon',
      'five.itemOther': 'Item',
      'five.kindFeatured': 'Featured UP',
      'five.kindStandard': 'Standard',
      'five.kindStandardWeapon': 'Standard weapon',
      'characterFive.title': 'Character Event 5-star characters',
      'characterFive.subtitle': 'Newest first. The UP column measures pulls since the previous UP character; the standard column measures pulls since the previous 5-star.',
      'characterFive.featured': 'Featured UP',
      'characterFive.standard': 'Standard-pool characters',
      'characterFive.featuredNote': 'On Character Event Wish, any non-standard 5-star character can only be that banner’s featured UP character. Pulls are counted from after the previous UP, including any standard 5-stars in between.',
      'characterFive.standardNote': 'Standard-pool 5-star characters. Yumemizuki Mizuki, Tighnari, Dehya, and Keqing count as featured during their own debut Event Wish.',
      'characterFive.count': 'Count: {n}',
      'characterFive.emptyFeatured': 'No featured UP 5-star characters in Character Event Wish yet.',
      'characterFive.emptyStandard': 'No standard-pool 5-star characters in Character Event Wish yet.',
      'characterFive.avgPity': 'Character Event avg. per 5-star',
      'characterFive.avgPitySub': '5-star intervals counted: {n}',
      'characterFive.avgUp': 'Avg. pulls per UP',
      'characterFive.avgUpSub': 'Complete UP cycles counted: {n}',
      'characterFive.noFiveIntervals': 'No confirmed 5-star interval yet',
      'characterFive.noUpIntervals': 'No confirmed complete UP cycle yet',
      'characterFive.upCostCaption': 'since last UP',
      'characterFive.fiveCostCaption': 'since last 5-star',
      'characterFive.pullUnit': 'wishes',
      'characterFive.pullUnitOne': 'wish',
      'characterFive.used': 'Used {n} wishes since the last 5-star',
      'characterFive.usedOne': 'Used {n} wish since the last 5-star',
      'characterFive.usedAtLeast': '≥ {n} wishes since the last 5-star',
      'characterFive.usedAtLeastOne': '≥ {n} wish since the last 5-star',
      'characterFive.upUsed': 'Used {n} wishes since the last UP',
      'characterFive.upUsedOne': 'Used {n} wish since the last UP',
      'characterFive.upUsedAtLeast': '≥ {n} wishes since the last UP',
      'characterFive.upUsedAtLeastOne': '≥ {n} wish since the last UP',
      'weaponFive.title': 'Weapon Event 5-star weapons',
      'weaponFive.subtitle': 'Newest first. The UP column measures pulls since the previous UP weapon; the standard column measures pulls since the previous 5-star.',
      'weaponFive.featured': 'Featured UP',
      'weaponFive.standard': 'Standard-pool weapons',
      'weaponFive.featuredNote': 'Featured rate-up weapons on Weapon Event Wish. Pulls are counted from after the previous UP weapon, including any standard 5-stars in between.',
      'weaponFive.standardNote': 'Standard-pool 5-star weapons. Some standard weapons were themselves rate-up on historical Weapon Event Wishes; the plugin uses its bundled banner record to count those periods as featured UP.',
      'weaponFive.count': 'Count: {n}',
      'weaponFive.emptyFeatured': 'No featured UP 5-star weapons in Weapon Event Wish yet.',
      'weaponFive.emptyStandard': 'No standard-pool 5-star weapons in Weapon Event Wish yet.',
      'weaponFive.avgPity': 'Weapon Event avg. per 5-star',
      'weaponFive.avgUp': 'Avg. pulls per UP',
      'notes.title': 'Data and calculation notes',
      'notes.official': 'Source: the official miHoYo wish-history getGachaLog API for the China and Global servers.',
      'notes.retention': 'The official service exposes only recent wish history. This plugin keeps each successful sync locally, so earlier official rows that are no longer returned can remain in this archive.',
      'notes.lowerBound': 'Current pity without a visible 5-star, and the earliest 5-star in the archive, are lower bounds marked with “≥”. Every other interval is measured between adjacent 5-stars.',
      'notes.noThirdParty': 'No third-party wish-statistics service, remote script, remote image, analytics code, or model call is used.',
      'footer.disclaimer': 'This plugin is not an official miHoYo or HoYoverse product.',
      'onboarding.title': 'Connect your wish history',
      'onboarding.subtitle': 'Three steps to read official data and keep it on this device.',
      'onboarding.step1Title': 'Open History in the game',
      'onboarding.step1Body': 'In Genshin Impact, open Wish → History, confirm the account, and wait for the list to load.',
      'onboarding.step2Title': 'Let this plugin read official data',
      'onboarding.step2Body': 'Choose “Find in local game logs”, or paste an official wish-history link.',
      'onboarding.step3Title': 'Analyze and save locally',
      'onboarding.step3Body': 'The plugin calls only the official miHoYo API and writes the result into a local DSH archive.',
      'onboarding.securityTitle': 'Privacy boundary',
      'onboarding.security1': 'Only the official API is contacted. No third-party wish-statistics service is involved.',
      'onboarding.security2': 'The authkey in a wish link is hidden by default, stays in DSH’s local credential store, and never appears in logs or API responses.',
      'onboarding.security3': 'The interface loads no remote images, scripts, or analytics code.',
      'onboarding.demoPrompt': 'No official link handy?',
      'onboarding.demoNote': 'The demo is only for previewing the interface and is not a real account result.',
      'onboarding.step2BodyNoAuto': 'Automatic discovery of local game logs is unavailable here; paste an official wish-history link instead.',
      'connect.discover': 'Find in local game logs',
      'connect.discovering': 'Searching and verifying…',
      'connect.discoverNote': 'Reads the local Genshin log and its own webCaches, then verifies any discovered link with the official API.',
      'connect.noAuto': 'Automatic local log discovery is not available here. Paste an official link instead.',
      'connect.or': 'or',
      'connect.pasteLabel': 'Official wish-history link',
      'connect.placeholder': 'Paste the official wish-history link (including authkey)',
      'connect.show': 'Show',
      'connect.hide': 'Hide',
      'connect.connect': 'Connect and sync',
      'connect.connecting': 'Verifying the official link…',
      'connect.privacy': 'The link is sent only to the official miHoYo endpoint, never to any third party.',
      'connect.helpTitle': 'How do I get the official link?',
      'connect.help1': 'On Windows: open Wish → History in the game and wait for the list to load, then choose “Find in local game logs” above.',
      'connect.help2': 'If auto-discovery fails: capture the complete link from the official wish-history page or official getGachaLog request (including authkey and region), then paste it below.',
      'connect.help3': 'authkey is a temporary read credential. Hand it only to this plugin’s local credential store; never post it in chat, screenshots, or third-party sites.',
      'manage.title': 'Connection and local data',
      'manage.subtitle': 'Replace the official link, clear its credential, or delete the local archive.',
      'manage.connectTitle': 'Connect official history',
      'manage.credentialTitle': 'Official read credential',
      'manage.credentialReady': 'An official read credential is stored locally. Its value is never shown in this page.',
      'manage.credentialMissing': 'No official read credential is stored.',
      'manage.disconnect': 'Disconnect and clear credential',
      'manage.disconnectConfirm': 'Clear the saved wish-link credential? The local archive stays, and you can sync again later with a new link.',
      'manage.archiveTitle': 'Local archive',
      'manage.currentAccount': 'Current account',
      'manage.deleteAccount': 'Delete this account’s local archive',
      'manage.deleteAccountConfirm': 'Delete this account’s local wish archive? This cannot be undone. If the link is still valid, the next sync will fetch whatever the official service currently returns.',
      'manage.noArchive': 'There is no local archive to delete.',
      'error.empty-link': 'Paste an official wish-history link.',
      'error.invalid-link': 'That is not a valid official link. Copy the complete link and try again.',
      'error.non-official-link': 'Only links on official miHoYo or HoYoverse domains are accepted.',
      'error.missing-authkey': 'The link has no authkey. Copy the complete official link again.',
      'error.unknown-region': 'The server cannot be determined from the link. Make sure it came from the official wish-history page.',
      'error.auth-invalid': 'The official read credential is invalid or expired. Open Wish History in the game again, then reconnect.',
      'error.rate-limited': 'The official API is rate-limiting requests. Try again in a little while.',
      'error.official-error': 'The official API returned an error (code {retcode}).',
      'error.network-error': 'Could not reach the official miHoYo API. Check the network and retry.',
      'error.timeout': 'The official API timed out. Try again later.',
      'error.http-error': 'The official API returned HTTP error {status}.',
      'error.invalid-response': 'The official API returned data that could not be understood.',
      'error.storage-unavailable': 'The local archive directory could not be read or written. Check permissions on the DSH data directory.',
      'error.busy': 'A sync or verification is already running. Please wait.',
      'error.no-credential': 'No official wish-history link is connected. Paste a link or find it on this computer first.',
      'error.discover-unsupported': 'Automatic discovery is available only on Windows desktop. Paste an official link instead.',
      'error.discover-not-found': 'No wish-history link was found in the local game logs. Open Wish → History in the game, wait for the list to load, and try again.',
      'error.discover-expired': 'The link found on this computer has expired. Open Wish History in the game again and retry.',
      'error.csrf': 'The page state was refreshed. Please try again.',
      'error.client-network': 'Could not reach the local plugin service. Make sure DSH is still running.',
      'error.invalid-request': 'The request was not valid. Please try again.',
      'error.payload-too-large': 'The pasted content is too long. Copy only the official link.',
      'error.account-not-found': 'No local archive was found for that account.',
      'error.not-found': 'The requested local endpoint was not found.',
      'error.unknown': 'Something went wrong. Please try again.',
    }

    const CSS = `
      .gws-page {
        height: 100%;
        min-height: 0;
        width: 100%;
        overflow-y: auto;
        box-sizing: border-box;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-base);
        font-family: inherit;
        -webkit-font-smoothing: antialiased;
      }
      .gws-page *, .gws-page *::before, .gws-page *::after { box-sizing: border-box; }
      .gws-container { width: 100%; max-width: 1180px; margin: 0 auto; padding: 28px 28px 48px; container-type: inline-size; }
      .gws-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; margin-bottom: 22px; }
      .gws-header h1 { margin: 8px 0 8px; font-size: clamp(26px, 3vw, 34px); line-height: 1.16; letter-spacing: -0.025em; font-weight: 750; }
      .gws-header p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.6; max-width: 680px; }
      .gws-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.4; }
      .gws-header-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding-top: 2px; }
      .gws-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 7px 13px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); font: inherit; font-size: 13px; font-weight: 600; line-height: 1.25; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease, opacity .15s ease; }
      .gws-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .gws-btn:focus-visible, .gws-icon-btn:focus-visible, .gws-chip:focus-visible, .gws-input:focus-visible, .gws-select:focus-visible, .gws-help summary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .gws-btn:disabled { cursor: not-allowed; opacity: .52; }
      .gws-btn-primary { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); }
      .gws-btn-primary:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
      .gws-btn-danger { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
      .gws-btn-danger:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 15%, transparent); }
      .gws-btn-quiet { background: transparent; color: var(--dsw-alias-label-secondary); }
      .gws-btn-block { width: 100%; }
      .gws-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); padding: 20px; min-width: 0; }
      .gws-card h2, .gws-card h3 { margin: 0; line-height: 1.3; }
      .gws-card h2 { font-size: 18px; letter-spacing: -0.01em; }
      .gws-card h3 { font-size: 15px; }
      .gws-muted { color: var(--dsw-alias-label-secondary); }
      .gws-small { font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
      .gws-section-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 10px 16px; margin-bottom: 14px; }
      .gws-section-head h2 { margin: 0 0 4px; font-size: 19px; line-height: 1.3; letter-spacing: -0.015em; }
      .gws-section-head p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
      .gws-stack { display: flex; flex-direction: column; gap: 14px; }
      .gws-page-section { margin-top: 22px; }
      .gws-alert { display: flex; align-items: flex-start; gap: 10px; padding: 11px 13px; border-radius: 11px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); font-size: 13px; line-height: 1.55; margin-bottom: 14px; }
      .gws-alert-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
      .gws-alert-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); }
      .gws-alert-info { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); }
      .gws-alert-warn { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, var(--dsw-alias-bg-layer-1)); }
      .gws-alert-body { flex: 1; min-width: 0; }
      .gws-alert-title { font-weight: 700; margin-bottom: 3px; }
      .gws-alert-dismiss { flex: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 18px; line-height: 1; cursor: pointer; padding: 2px 4px; border-radius: 6px; }
      .gws-alert-dismiss:hover { color: var(--dsw-alias-label-primary); }
      .gws-progress { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
      .gws-progress-fill { height: 100%; border-radius: inherit; background: var(--dsw-alias-brand-primary); transition: width .3s ease; }
      .gws-overline-row { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; color: var(--dsw-alias-label-secondary); font-size: 12px; margin-top: 7px; }
      .gws-accountbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; margin-bottom: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
      .gws-account-note { flex-basis: 100%; padding-top: 9px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
      .gws-account-summary { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .gws-account-mark { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-state-warn-primary); }
      .gws-account-name { font-size: 13px; font-weight: 700; line-height: 1.35; }
      .gws-account-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.4; }
      .gws-account-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .gws-select { min-height: 34px; max-width: 260px; padding: 5px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }
      .gws-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 22px; }
      .gws-kpi { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }
      .gws-kpi-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.4; }
      .gws-kpi-value { margin-top: 7px; font-size: clamp(24px, 3vw, 32px); line-height: 1.1; font-weight: 750; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
      .gws-kpi-sub { margin-top: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; min-height: 34px; }
      .gws-kpi-five .gws-kpi-value { color: var(--dsw-alias-state-warn-primary); }
      .gws-kpi-four .gws-kpi-value { color: var(--dsw-alias-brand-primary); }
      .gws-pools { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 12px; }
      .gws-pool { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 15px; min-width: 0; }
      .gws-pool-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .gws-pool-title { font-size: 14px; font-weight: 700; line-height: 1.35; }
      .gws-pool-total { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
      .gws-pool-hint { min-height: 18px; margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
      .gws-pool-pity-row { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; margin-top: 11px; }
      .gws-pool-caption { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .gws-pool-pity { font-size: 23px; font-weight: 750; line-height: 1.1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
      .gws-pool-pity > span { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-secondary); letter-spacing: 0; }
      .gws-pool-pity-rule { margin-top: 9px; }
      .gws-pool-pity-note { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
      .gws-pool-counts { margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
      .gws-pool-last { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11px; line-height: 1.5; }
      .gws-pool-last-label { color: var(--dsw-alias-label-secondary); margin-right: 4px; }
      .gws-pool-last-name { font-weight: 650; }
      .gws-pool-last-meta { color: var(--dsw-alias-label-secondary); }
      .gws-pool-split { margin-top: 7px; padding: 5px 8px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 11px; font-weight: 600; line-height: 1.45; }
      .gws-charfive-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; align-items: start; }
      .gws-charfive-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 12px; margin-bottom: 14px; }
      .gws-charfive-metric { min-width: 0; padding: 13px 15px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
      .gws-charfive-metric-up { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1)); }
      .gws-charfive-metric-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.4; }
      .gws-charfive-metric-value { margin-top: 4px; font-size: 26px; font-weight: 750; line-height: 1.15; letter-spacing: -0.025em; font-variant-numeric: tabular-nums; }
      .gws-charfive-metric-up .gws-charfive-metric-value { color: var(--dsw-alias-brand-primary); }
      .gws-charfive-metric-sub { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
      .gws-charfive-column { min-width: 0; padding: 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
      .gws-charfive-featured { border-top: 2px solid var(--dsw-alias-state-warn-primary); }
      .gws-charfive-standard { border-top: 2px solid var(--dsw-alias-border-l2); }
      .gws-charfive-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
      .gws-charfive-head h3 { margin: 0 0 3px; font-size: 14px; line-height: 1.35; }
      .gws-charfive-head p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
      .gws-charfive-count { flex: none; padding: 2px 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; white-space: nowrap; }
      .gws-charfive-featured .gws-charfive-count { color: var(--dsw-alias-state-warn-primary); }
      .gws-charfive-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; max-height: 420px; margin: 0; padding: 2px; overflow-y: auto; list-style: none; }
      .gws-charfive-tile { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; padding: 10px 4px 8px; border: 1px solid transparent; border-radius: 12px; background: var(--dsw-alias-bg-layer-2); text-align: center; }
      .gws-charfive-tile:hover { border-color: var(--dsw-alias-border-l2); }
      .gws-charfive-avatar { display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; flex: none; overflow: hidden; border-radius: 14px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-state-warn-primary); }
      .gws-charfive-avatar img { display: block; width: 100%; height: 100%; object-fit: contain; }
      .gws-charfive-tile-pulls { display: flex; align-items: baseline; justify-content: center; gap: 2px; line-height: 1.1; font-variant-numeric: tabular-nums; }
      .gws-charfive-pulls-value { font-size: 22px; font-weight: 750; letter-spacing: -0.02em; }
      .gws-charfive-pulls-unit { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .gws-charfive-tile-caption { color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.2; }
      .gws-charfive-tile-lower .gws-charfive-pulls-value { color: var(--dsw-alias-label-secondary); }
      .gws-sr-only { position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden !important; clip: rect(0, 0, 0, 0) !important; white-space: nowrap !important; border: 0 !important; }
      .gws-charfive-empty { padding: 24px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; text-align: center; }
      .gws-five-layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; align-items: start; }
      .gws-chart-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }
      .gws-chart-card h3 { margin: 0 0 3px; font-size: 14px; }
      .gws-chart-card .gws-chart-sub { margin: 0 0 13px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
      .gws-chart-count { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
      .gws-barcard-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .gws-bars { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); align-items: end; gap: 5px; height: 208px; padding: 10px 0 0; }
      .gws-bar-col { display: flex; flex-direction: column; align-items: stretch; justify-content: flex-end; height: 100%; min-width: 0; gap: 4px; }
      .gws-bar-col:focus-visible, .gws-month-col:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 4px; border-radius: 6px; }
      .gws-bar-value { min-height: 15px; text-align: center; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-secondary); }
      .gws-bar-track { display: flex; align-items: flex-end; height: 148px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .gws-bar { width: 100%; min-height: 0; border-radius: 5px 5px 0 0; background: var(--dsw-alias-state-warn-primary); transition: height .25s ease; }
      .gws-bar-label { display: block; overflow: hidden; text-align: center; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.3; }
      .gws-empty-chart { display: flex; align-items: center; justify-content: center; min-height: 190px; padding: 20px; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; text-align: center; }
      .gws-months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); align-items: end; gap: 5px; height: 182px; padding-top: 8px; }
      .gws-month-col { display: flex; flex-direction: column; align-items: stretch; justify-content: flex-end; height: 100%; min-width: 0; gap: 5px; }
      .gws-month-track { display: flex; align-items: flex-end; height: 142px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .gws-month-bar { position: relative; width: 100%; min-height: 0; border-radius: 4px 4px 0 0; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 72%, transparent); overflow: hidden; }
      .gws-month-five { position: absolute; left: 0; right: 0; bottom: 0; background: var(--dsw-alias-state-warn-primary); }
      .gws-month-label { overflow: hidden; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.2; white-space: nowrap; }
      .gws-five-list-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }
      .gws-five-list-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
      .gws-five-list-head h3 { margin: 0; font-size: 14px; }
      .gws-five-list { margin: 0; padding: 0; list-style: none; max-height: 322px; overflow-y: auto; }
      .gws-five-row { display: flex; align-items: center; gap: 10px; padding: 10px 1px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .gws-five-row:first-child { border-top: 0; }
      .gws-five-glyph { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 27px; height: 27px; border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-state-warn-primary); }
      .gws-five-glyph img { display: block; width: 100%; height: 100%; object-fit: contain; }
      .gws-five-main { flex: 1; min-width: 0; }
      .gws-five-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 650; line-height: 1.4; }
      .gws-five-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }
      .gws-five-pulls { flex: none; text-align: right; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .gws-five-pulls-lower { color: var(--dsw-alias-label-secondary); font-weight: 600; }
      .gws-empty-list { padding: 24px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; text-align: center; }
      .gws-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .gws-chip { border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; padding: 5px 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 1.35; cursor: pointer; }
      .gws-chip:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
      .gws-chip[aria-pressed="true"] { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); font-weight: 650; }
      .gws-trend-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }
      .gws-trend-card h3 { margin: 0 0 3px; font-size: 14px; }
      .gws-trend-card p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
      .gws-table-wrap { overflow-x: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
      .gws-table { width: 100%; border-collapse: collapse; font-size: 12px; line-height: 1.45; }
      .gws-table th { padding: 10px 14px; text-align: left; color: var(--dsw-alias-label-secondary); font-weight: 600; font-size: 11px; white-space: nowrap; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .gws-table td { padding: 9px 14px; border-top: 1px solid var(--dsw-alias-border-l1); vertical-align: middle; }
      .gws-table tr:first-child td { border-top: 0; }
      .gws-table .gws-nowrap { white-space: nowrap; font-variant-numeric: tabular-nums; }
      .gws-rank { white-space: nowrap; letter-spacing: 1px; font-size: 11px; }
      .gws-rank-5 { color: var(--dsw-alias-state-warn-primary); }
      .gws-rank-4 { color: var(--dsw-alias-brand-primary); }
      .gws-rank-3 { color: var(--dsw-alias-label-secondary); }
      .gws-item-cell { min-width: 120px; font-weight: 600; }
      .gws-notes { margin-top: 22px; background: var(--dsw-alias-bg-layer-1); }
      .gws-notes h2 { margin-bottom: 10px; font-size: 14px; }
      .gws-notes ul { margin: 0; padding-left: 18px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.7; }
      .gws-notes li + li { margin-top: 4px; }
      .gws-footer { margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; text-align: center; }
      .gws-onboarding { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 16px; margin-top: 22px; align-items: start; }
      .gws-onboarding h2 { margin: 0 0 5px; font-size: 20px; letter-spacing: -0.015em; }
      .gws-onboarding-intro { margin: 0 0 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.55; }
      .gws-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin: 0 0 18px; padding: 0; list-style: none; }
      .gws-step { padding: 11px 12px; border-radius: 11px; background: var(--dsw-alias-bg-layer-2); }
      .gws-step-num { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); font-size: 11px; font-weight: 700; margin-bottom: 6px; }
      .gws-step-title { margin-bottom: 3px; font-size: 12px; font-weight: 700; line-height: 1.4; }
      .gws-step-body { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
      .gws-connect { min-width: 0; }
      .gws-connect-main { display: flex; flex-direction: column; gap: 9px; }
      .gws-connect-main .gws-btn-block { margin-top: 1px; }
      .gws-discover-note { margin: -1px 0 2px; }
      .gws-or { display: flex; align-items: center; gap: 10px; margin: 15px 0 12px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .gws-or::before, .gws-or::after { content: ""; flex: 1; height: 1px; background: var(--dsw-alias-border-l1); }
      .gws-field-label { display: block; margin-bottom: 5px; font-size: 12px; font-weight: 650; }
      .gws-input-row { display: flex; gap: 6px; align-items: stretch; }
      .gws-input { width: 100%; min-width: 0; min-height: 38px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.4; }
      .gws-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .78; }
      .gws-input:disabled { opacity: .6; }
      .gws-privacy-line { margin: 0; }
      .gws-help { margin-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 11px; }
      .gws-help summary { cursor: pointer; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.5; }
      .gws-help summary:hover { color: var(--dsw-alias-label-primary); }
      .gws-help-body { padding-top: 9px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; }
      .gws-help-body p { margin: 0; }
      .gws-help-body p + p { margin-top: 6px; }
      .gws-check-list { display: flex; flex-direction: column; gap: 11px; margin: 12px 0 0; padding: 0; list-style: none; }
      .gws-check-list li { display: flex; gap: 9px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
      .gws-check-mark { flex: none; width: 18px; height: 18px; margin-top: 1px; border-radius: 50%; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; }
      .gws-demo-box { margin-top: 20px; padding: 13px; border-radius: 11px; background: var(--dsw-alias-bg-layer-2); }
      .gws-demo-box p { margin: 0 0 5px; font-size: 12px; line-height: 1.5; }
      .gws-demo-box p + p { color: var(--dsw-alias-label-secondary); margin-bottom: 10px; }
      .gws-demo-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; margin-bottom: 14px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 11px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, var(--dsw-alias-bg-layer-1)); font-size: 12px; line-height: 1.5; }
      .gws-demo-badge { display: inline-flex; align-items: center; padding: 2px 7px; margin-right: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-state-warn-primary); font-weight: 700; font-size: 11px; white-space: nowrap; }
      .gws-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 46vh; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .gws-spinner { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l1); border-top-color: var(--dsw-alias-brand-primary); animation: gws-spin .85s linear infinite; }
      .gws-btn .gws-spinner { width: 14px; height: 14px; border-width: 1.5px; border-top-color: currentColor; border-color: color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; }
      @keyframes gws-spin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .gws-spinner { animation-duration: 2s; } .gws-progress-fill, .gws-bar, .gws-btn { transition: none; } }
      .gws-overlay { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: flex-start; justify-content: center; padding: 28px 18px; overflow-y: auto; background: color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent); }
      .gws-modal { width: min(700px, 100%); max-height: calc(100vh - 56px); overflow-y: auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: 18px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); padding: 22px; box-shadow: 0 18px 60px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent); }
      .gws-modal:focus { outline: none; }
      .gws-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 14px; }
      .gws-modal-head h2 { margin: 0 0 4px; font-size: 21px; letter-spacing: -0.015em; }
      .gws-modal-head p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
      .gws-icon-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 30px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 20px; line-height: 1; cursor: pointer; }
      .gws-icon-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .gws-modal-section { padding-top: 16px; margin-top: 16px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .gws-modal-section:first-of-type { margin-top: 0; }
      .gws-modal-section h3 { margin: 0 0 5px; font-size: 14px; }
      .gws-modal-section > p { margin: 0 0 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
      .gws-modal-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
      .gws-modal-account { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); margin: 8px 0 10px; font-size: 12px; line-height: 1.5; }
      @container (max-width: 820px) {
        .gws-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .gws-onboarding { grid-template-columns: 1fr; }
        .gws-five-layout { grid-template-columns: 1fr; }
        .gws-kpi-sub { min-height: 0; }
      }
      @container (max-width: 660px) {
        .gws-header { flex-direction: column; gap: 12px; margin-bottom: 16px; }
        .gws-header-actions { justify-content: flex-start; width: 100%; }
        .gws-header-actions .gws-btn { flex: 1 1 auto; }
      }
      @media (max-width: 900px) {
        .gws-container { padding: 22px 20px 40px; }
        .gws-onboarding { grid-template-columns: 1fr; }
        .gws-five-layout { grid-template-columns: 1fr; }
        .gws-kpi-sub { min-height: 0; }
      }
      @media (max-width: 640px) {
        .gws-container { padding: 18px 14px 34px; }
        .gws-header { flex-direction: column; gap: 12px; margin-bottom: 16px; }
        .gws-header-actions { justify-content: flex-start; width: 100%; }
        .gws-header-actions .gws-btn { flex: 1 1 auto; }
        .gws-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
        .gws-kpi { padding: 13px; }
        .gws-kpi-value { font-size: 25px; }
        .gws-pools { grid-template-columns: repeat(auto-fit, minmax(158px, 1fr)); }
        .gws-steps { grid-template-columns: 1fr; }
        .gws-barcard-head { display: block; }
        .gws-chart-count { display: inline-flex; margin-top: 6px; }
        .gws-bars { height: 188px; gap: 3px; }
        .gws-bar-track { height: 128px; }
        .gws-bar-label { font-size: 9px; }
        .gws-months { gap: 3px; height: 160px; }
        .gws-month-track { height: 122px; }
        .gws-month-label { font-size: 9px; }
        .gws-table th, .gws-table td { padding-left: 10px; padding-right: 10px; }
        .gws-overlay { padding: 12px 8px; align-items: flex-end; }
        .gws-modal { max-height: calc(100vh - 24px); padding: 18px 14px; border-radius: 16px; }
        .gws-card { padding: 16px; }
      }
      @media (max-width: 390px) {
        .gws-container { padding-left: 12px; padding-right: 12px; }
        .gws-kpi-value { font-size: 23px; }
        .gws-pool-pity { font-size: 21px; }
        .gws-btn { padding-left: 10px; padding-right: 10px; }
      }
    `

    function readLang() {
      return typeof document !== 'undefined' && document.documentElement.lang
        ? document.documentElement.lang
        : undefined
    }

    function formatNumber(value, lang) {
      try {
        return new Intl.NumberFormat(lang || undefined).format(value)
      } catch {
        return String(value)
      }
    }

    function formatPercent(rate) {
      if (!Number.isFinite(rate)) return '—'
      const value = (rate * 100).toFixed(2).replace(/\.?0+$/, '')
      return `${value}%`
    }

    function formatAverage(value) {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
      return Number(value).toFixed(1).replace(/\.0$/, '')
    }

    function formatSyncTime(iso, lang) {
      if (!iso) return '—'
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return '—'
      try {
        return new Intl.DateTimeFormat(lang || undefined, {
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', hour12: false,
        }).format(date)
      } catch {
        return iso.slice(0, 16).replace('T', ' ')
      }
    }

    function displayWishTime(time) {
      return typeof time === 'string' && time.length >= 16 ? time.slice(0, 16) : String(time || '—')
    }

    function normalizeIconKey(name) {
      return String(name || '').normalize('NFKC').toLowerCase().replace(/[\s·•・.'’\-_]/g, '')
    }

    function itemIconUrl(icons, name) {
      const file = icons && icons[normalizeIconKey(name)]
      return file ? apiUrl(`icon/${encodeURIComponent(file)}`) : null
    }

    function poolLabel(t, key) {
      const translated = t(`pool.${key}`)
      return translated === `pool.${key}` ? t('pool.other') : translated
    }

    function itemTypeLabel(t, itemType) {
      const value = String(itemType || '').trim()
      const key = value.normalize('NFKC').toLowerCase()
      if (['character', '角色', 'キャラクター', '캐릭터', 'personaje', 'personnage', 'charakter', 'персонаж', 'personagem', 'karakter', 'nhân vật', 'ตัวละคร', 'personaggio'].includes(key)) {
        return t('five.itemCharacter')
      }
      if (['weapon', '武器', '무기', 'arma', 'arme', 'waffe', 'оружие', 'senjata', 'vũ khí', 'อาวุธ', 'silah'].includes(key)) {
        return t('five.itemWeapon')
      }
      return value || t('five.itemOther')
    }

    function poolKeyForGachaType(gachaType) {
      const value = String(gachaType || '')
      if (value === '301' || value === '400') return 'character'
      if (value === '302') return 'weapon'
      if (value === '200') return 'standard'
      if (value === '100') return 'novice'
      if (value === '500') return 'chronicled'
      return 'other'
    }

    function serverLabel(t, account) {
      const global = account?.gameBiz === 'hk4e_global' || String(account?.region || '').startsWith('os_')
      const base = global ? t('region.os') : t('region.cn')
      return account?.region ? `${base} · ${account.region}` : base
    }

    function errorText(t, error) {
      const code = error && typeof error.code === 'string' ? error.code : 'unknown'
      const key = `error.${code}`
      let text = t(key, { ...(error || {}), retcode: error?.retcode ?? '—', status: error?.status ?? '—' })
      if (text === key) text = t('error.unknown')
      return text
    }

    function apiUrl(path) {
      const relative = API + path
      if (typeof document === 'undefined') return `/${relative}`
      const url = new URL(relative, document.baseURI)
      return `${url.pathname}${url.search}`
    }

    async function getJson(path) {
      const response = await fetch(apiUrl(path), {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok || !data || data.ok !== true) {
        throw data?.error || { code: 'client-network' }
      }
      return data
    }

    async function postJson(path, token, body) {
      try {
        const response = await fetch(apiUrl(path), {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            'x-genshin-wish-csrf': token || '',
          },
          body: JSON.stringify(body || {}),
        })
        let data = null
        try { data = await response.json() } catch {}
        if (data && typeof data === 'object') return data
        return { ok: false, error: { code: 'client-network' } }
      } catch {
        return { ok: false, error: { code: 'client-network' } }
      }
    }

    function StarGlyph({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'currentColor',
        'aria-hidden': 'true', focusable: 'false', style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M18 3.4c.78 6.83 2.37 8.42 9.2 9.2-6.83.78-8.42 2.37-9.2 9.2-.78-6.83-2.37-8.42-9.2-9.2 6.83-.78 8.42-2.37 9.2-9.2Z' }),
        h('path', { d: 'M28.4 21.7c.38 3.26 1.14 4.02 4.4 4.4-3.26.38-4.02 1.14-4.4 4.4-.38-3.26-1.14-4.02-4.4-4.4 3.26-.38 4.02-1.14 4.4-4.4Z', opacity: .72 }),
      )
    }

    function NavIcon() {
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16 } }, h(StarGlyph, { size: 16 }))
    }

    function Spinner() {
      return h('span', { className: 'gws-spinner', 'aria-hidden': 'true' })
    }

    function Button({ kind, busy, children, ...rest }) {
      const cls = `gws-btn${kind === 'primary' ? ' gws-btn-primary' : ''}${kind === 'danger' ? ' gws-btn-danger' : ''}${kind === 'quiet' ? ' gws-btn-quiet' : ''}${rest.block ? ' gws-btn-block' : ''}`
      const { block, ...buttonProps } = rest
      return h('button', { type: 'button', ...buttonProps, className: cls }, busy ? h(Spinner) : null, children)
    }

    function Alert({ tone = 'info', title, children, onDismiss, dismissLabel }) {
      return h('div', { className: `gws-alert gws-alert-${tone}`, role: tone === 'error' ? 'alert' : 'status' },
        h('div', { className: 'gws-alert-body' },
          title ? h('div', { className: 'gws-alert-title' }, title) : null,
          children,
        ),
        onDismiss ? h('button', { type: 'button', className: 'gws-alert-dismiss', onClick: onDismiss, 'aria-label': dismissLabel }, '×') : null,
      )
    }

    function Loading({ t }) {
      return h('div', { className: 'gws-loading', role: 'status', 'aria-live': 'polite' },
        h(Spinner),
        h('span', null, t('common.loading')),
      )
    }

    function PageHeader({ t, view, isDemo, busy, jobRunning, onRefresh, onOpenManage, onConnect, onExitDemo, syncAccount }) {
      const actions = []
      if (isDemo) {
        actions.push(h(Button, { key: 'demo-exit', kind: 'primary', onClick: onExitDemo }, t('demo.exit')))
      } else {
        if (view?.credentialConfigured) {
          const syncingOther = syncAccount && (!view.activeAccountId || syncAccount.id !== view.activeAccountId)
          const label = jobRunning
            ? t('actions.syncing')
            : syncingOther
              ? t('account.syncOther', { uid: syncAccount.uidMasked || '••••' })
              : t('actions.refresh')
          actions.push(h(Button, { key: 'refresh', kind: 'primary', busy: busy === 'refresh' || jobRunning, disabled: !!busy || jobRunning, onClick: onRefresh }, label))
        } else if (view) {
          actions.push(h(Button, { key: 'connect', kind: 'primary', onClick: onConnect, disabled: !!busy }, t('actions.connect')))
        }
        if (view && (view.active || view.credentialConfigured)) {
          actions.push(h(Button, { key: 'manage', onClick: onOpenManage, disabled: false }, t('actions.manage')))
        }
      }
      return h('header', { className: 'gws-header' },
        h('div', null,
          h('div', { className: 'gws-pill' }, h(StarGlyph, { size: 12 }), isDemo ? t('demo.pill') : t('header.privacy')),
          h('h1', null, t('header.title')),
          h('p', null, t('header.subtitle')),
        ),
        actions.length ? h('div', { className: 'gws-header-actions' }, actions) : null,
      )
    }

    function JobBanner({ t, job, onDismiss, onReconnect }) {
      if (!job || job.status === 'idle') return null
      if (job.status === 'running') {
        const progress = job.progress || {}
        const done = Number(progress.doneTypes) || 0
        const total = Math.max(1, Number(progress.totalTypes) || 6)
        const phase = progress.phase || 'starting'
        let detail = t('job.starting')
        if (phase === 'fetching') {
          detail = t('job.fetching', {
            pool: poolLabel(t, poolKeyForGachaType(progress.gachaType)),
            page: progress.page || 1,
            fetched: progress.fetched || 0,
          })
        } else if (phase === 'rate-limited') {
          detail = t('job.rateLimited', { seconds: progress.retryInSeconds || 60 })
        } else if (phase === 'type-done') {
          detail = t('job.typeDone', { done, total })
        } else if (phase === 'finishing') {
          detail = t('job.finishing')
        }
        const percent = Math.max(0, Math.min(100, Math.round(((done + (phase === 'fetching' || phase === 'rate-limited' ? 0.25 : 0)) / total) * 100)))
        return h('div', { className: 'gws-alert gws-alert-info', role: 'status', 'aria-live': 'polite' },
          h('div', { className: 'gws-alert-body' },
            h('div', { className: 'gws-alert-title' }, t('job.runningTitle')),
            h('div', null, detail),
            h('div', { className: 'gws-progress', style: { marginTop: 9 }, role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done, 'aria-label': t('job.typesProgress', { done, total }) },
              h('div', { className: 'gws-progress-fill', style: { width: `${percent}%` } }),
            ),
            h('div', { className: 'gws-overline-row' },
              h('span', null, t('job.typesProgress', { done, total })),
              h('span', null, `${percent}%`),
            ),
          ),
        )
      }
      if (job.status === 'success') {
        const summary = job.summary || {}
        const body = summary.fetched === 0
          ? t('job.doneEmpty')
          : t('job.doneBody', { fetched: summary.fetched || 0, added: summary.added || 0, total: summary.total || 0 })
        return h(Alert, { tone: 'success', title: t('job.doneTitle'), onDismiss, dismissLabel: t('common.dismiss') },
          h('div', null, body),
          Array.isArray(summary.warnings) && summary.warnings.length > 0
            ? h('div', { className: 'gws-small', style: { marginTop: 5 } }, t('job.warningCount', { n: summary.warnings.length }))
            : null,
        )
      }
      if (job.status === 'error') {
        const error = job.error || { code: 'unknown' }
        return h('div', { className: 'gws-alert gws-alert-error', role: 'alert' },
          h('div', { className: 'gws-alert-body' },
            h('div', { className: 'gws-alert-title' }, t('job.errorTitle')),
            h('div', null, errorText(t, error)),
            error.code === 'auth-invalid' && onReconnect
              ? h('div', { style: { marginTop: 8 } }, h(Button, { kind: 'primary', onClick: onReconnect }, t('actions.connect')))
              : null,
          ),
        )
      }
      return null
    }

    function KpiCard({ t, kind, labelKey, value, sub }) {
      return h('div', { className: `gws-kpi${kind ? ` gws-kpi-${kind}` : ''}` },
        h('div', { className: 'gws-kpi-label' }, t(labelKey)),
        h('div', { className: 'gws-kpi-value' }, value),
        h('div', { className: 'gws-kpi-sub' }, sub),
      )
    }

    function FeaturedFiveGroup({ t, kind, items, lang, labels, icons }) {
      const featured = kind === 'featured'
      const { title, note, empty, count } = labels
      return h('div', { className: `gws-charfive-column gws-charfive-${kind}` },
        h('div', { className: 'gws-charfive-head' },
          h('div', null,
            h('h3', null, title),
            h('p', null, note),
          ),
          h('span', { className: 'gws-charfive-count' }, count),
        ),
        items.length === 0
          ? h('div', { className: 'gws-charfive-empty' }, empty)
          : h('ul', { className: 'gws-charfive-list', 'aria-label': title },
              items.map(item => {
                const cost = featured ? (item.upPulls ?? item.pulls) : item.pulls
                const lower = featured ? Boolean(item.upPullsLowerBound) : item.lowerBound
                const one = cost === 1
                let pullText
                if (featured) {
                  pullText = lower
                    ? (one ? t('characterFive.upUsedAtLeastOne', { n: cost }) : t('characterFive.upUsedAtLeast', { n: cost }))
                    : (one ? t('characterFive.upUsedOne', { n: cost }) : t('characterFive.upUsed', { n: cost }))
                } else {
                  pullText = lower
                    ? (one ? t('characterFive.usedAtLeastOne', { n: cost }) : t('characterFive.usedAtLeast', { n: cost }))
                    : (one ? t('characterFive.usedOne', { n: cost }) : t('characterFive.used', { n: cost }))
                }
                const pullUnit = one ? t('characterFive.pullUnitOne') : t('characterFive.pullUnit')
                const costCaption = featured ? t('characterFive.upCostCaption') : t('characterFive.fiveCostCaption')
                const icon = itemIconUrl(icons, item.name)
                const spoken = `${item.name} · ${displayWishTime(item.time)} · ${pullText}`
                return h('li', {
                  className: `gws-charfive-tile${lower ? ' gws-charfive-tile-lower' : ''}`,
                  key: item.id, title: spoken,
                },
                  h('div', { className: 'gws-charfive-avatar', 'aria-hidden': 'true' },
                    icon
                      ? h('img', { src: icon, alt: '', loading: 'lazy', decoding: 'async', draggable: false })
                      : h(StarGlyph, { size: 22 }),
                  ),
                  h('div', { className: 'gws-charfive-tile-pulls', 'aria-hidden': 'true' },
                    h('span', { className: 'gws-charfive-pulls-value' }, `${lower ? '≥' : ''}${formatNumber(cost, lang)}`),
                    h('span', { className: 'gws-charfive-pulls-unit' }, pullUnit),
                  ),
                  h('div', { className: 'gws-charfive-tile-caption', 'aria-hidden': 'true' }, costCaption),
                  h('span', { className: 'gws-sr-only' }, spoken),
                )
              }),
            ),
      )
    }

    function FiveSplitSection({
      t, id, title, subtitle, pool, featuredItems, standardItems,
      featuredLabels, standardLabels, lang, avgPityLabel, avgUpLabel, icons,
    }) {
      return h('section', { className: 'gws-page-section', 'aria-labelledby': id },
        h('div', { className: 'gws-section-head' },
          h('div', null,
            h('h2', { id }, title),
            h('p', null, subtitle),
          ),
        ),
        h('div', { className: 'gws-charfive-metrics' },
          h('div', { className: 'gws-charfive-metric' },
            h('div', { className: 'gws-charfive-metric-label' }, avgPityLabel),
            h('div', { className: 'gws-charfive-metric-value' }, formatAverage(pool.avgPity5)),
            h('div', { className: 'gws-charfive-metric-sub' },
              pool.exactFiveCount > 0
                ? t('characterFive.avgPitySub', { n: pool.exactFiveCount })
                : t('characterFive.noFiveIntervals'),
            ),
          ),
          h('div', { className: 'gws-charfive-metric gws-charfive-metric-up' },
            h('div', { className: 'gws-charfive-metric-label' }, avgUpLabel),
            h('div', { className: 'gws-charfive-metric-value' }, formatAverage(pool.avgUpPulls)),
            h('div', { className: 'gws-charfive-metric-sub' },
              pool.exactUpCycles > 0
                ? t('characterFive.avgUpSub', { n: pool.exactUpCycles })
                : t('characterFive.noUpIntervals'),
            ),
          ),
        ),
        h('div', { className: 'gws-charfive-grid' },
          h(FeaturedFiveGroup, {
            t, kind: 'featured', items: featuredItems, lang, labels: featuredLabels, icons,
          }),
          h(FeaturedFiveGroup, {
            t, kind: 'standard', items: standardItems, lang, labels: standardLabels, icons,
          }),
        ),
      )
    }

    function Dashboard({ t, view, busy, onDemo, isDemo, onSelectAccount, icons }) {
      const active = view.active
      const account = active.account
      const stats = active.stats
      const lang = readLang()
      const [poolFilter, setPoolFilter] = useState('all')
      const [filterFromUser, setFilterFromUser] = useState(false)
      const selectedPool = filterFromUser && stats.pools.some(pool => pool.key === poolFilter) ? poolFilter : 'all'
      useEffect(() => {
        if (!filterFromUser) return
        if (!stats.pools.some(pool => pool.key === poolFilter)) {
          setPoolFilter('all')
          setFilterFromUser(false)
        }
      }, [stats.pools, poolFilter, filterFromUser])

      const visibleFives = useMemo(() => selectedPool === 'all'
        ? stats.fiveHistory
        : stats.fiveHistory.filter(item => item.pool === selectedPool), [stats.fiveHistory, selectedPool])
      const hasPreciseIntervals = stats.overall.exactFiveIntervals > 0
      const maxBucket = Math.max(1, ...stats.pityBuckets.map(bucket => bucket.count))
      const characterPool = stats.pools.find(pool => pool.key === 'character') || null
      const characterFives = characterPool
        ? stats.fiveHistory.filter(item => item.pool === 'character')
        : []
      const featuredCharacterFives = characterFives.filter(item => item.group === 'featured')
      const standardCharacterFives = characterFives.filter(item => item.group === 'standard')
      const weaponPool = stats.pools.find(pool => pool.key === 'weapon') || null
      const weaponFives = weaponPool
        ? stats.fiveHistory.filter(item => item.pool === 'weapon')
        : []
      const featuredWeaponFives = weaponFives.filter(item => item.group === 'featured')
      const standardWeaponFives = weaponFives.filter(item => item.group === 'standard')
      const linkedAccount = (view.accounts || []).find(item => item.id === view.credentialAccountId) || null
      const credentialAccount = linkedAccount || (view.credentialAccountId && view.credentialUidMasked
        ? { id: view.credentialAccountId, uidMasked: view.credentialUidMasked }
        : null)
      const jobRunningHere = view.job?.status === 'running'
      let accountNote = null
      if (!isDemo && view.credentialConfigured && !jobRunningHere) {
        if (!view.credentialAccountId) accountNote = t('account.unboundHint')
        else if (!credentialAccount) accountNote = t('account.syncUnknown')
        else if (credentialAccount.id !== account.id) {
          accountNote = t('account.syncBindingHint', { uid: credentialAccount.uidMasked || '••••' })
        }
      }

      function pickPool(key) {
        setPoolFilter(key)
        setFilterFromUser(true)
      }

      return h(React.Fragment, null,
        isDemo ? h('div', { className: 'gws-demo-banner', role: 'status' },
          h('div', null, h('span', { className: 'gws-demo-badge' }, t('demo.badge')), t('demo.banner')),
        ) : null,

        isDemo ? null : h('div', { className: 'gws-accountbar' },
          h('div', { className: 'gws-account-summary' },
            h('span', { className: 'gws-account-mark', 'aria-hidden': 'true' }, h(StarGlyph, { size: 16 })),
            h('div', null,
              h('div', { className: 'gws-account-name' }, t('account.uid', { uid: account.uidMasked || '••••' })),
              h('div', { className: 'gws-account-meta' },
                `${serverLabel(t, account)} · ${account.lastSyncedAt ? t('account.syncedAt', { time: formatSyncTime(account.lastSyncedAt, lang) }) : t('account.neverSynced')}`,
              ),
            ),
          ),
          (view.accounts && view.accounts.length > 1)
            ? h('div', { className: 'gws-account-controls' },
                h('label', { className: 'gws-small', htmlFor: 'gws-account-select' }, t('account.switch')),
                h('select', {
                  id: 'gws-account-select', className: 'gws-select', value: account.id,
                  'aria-label': t('account.switch'), disabled: !!busy || jobRunningHere,
                  onChange: event => onSelectAccount(event.target.value),
                }, view.accounts.map(item => h('option', { key: item.id, value: item.id }, `${item.uidMasked || '••••'} · ${formatNumber(item.total, lang)}`))),
              )
            : null,
          accountNote ? h('div', { className: 'gws-account-note' }, accountNote) : null,
        ),

        h('div', { className: 'gws-kpis' },
          h(KpiCard, { t, labelKey: 'kpi.total', value: formatNumber(stats.overall.total, lang), sub: t('kpi.totalSub') }),
          h(KpiCard, { t, kind: 'five', labelKey: 'kpi.five', value: formatNumber(stats.overall.five, lang), sub: t('kpi.fiveSub', { rate: formatPercent(stats.overall.fiveRate) }) }),
          h(KpiCard, { t, kind: 'four', labelKey: 'kpi.four', value: formatNumber(stats.overall.four, lang), sub: t('kpi.fourSub', { rate: formatPercent(stats.overall.fourRate) }) }),
          h(KpiCard, {
            t, labelKey: 'kpi.avg', value: formatAverage(stats.overall.avgPity5),
            sub: stats.overall.exactFiveIntervals > 0
              ? t('kpi.avgSub', { n: stats.overall.exactFiveIntervals })
              : t('kpi.avgNone'),
          }),
        ),

        h('section', { className: 'gws-page-section', 'aria-labelledby': 'gws-pools-title' },
          h('div', { className: 'gws-section-head' },
            h('div', null, h('h2', { id: 'gws-pools-title' }, t('pools.title')), h('p', null, t('pools.subtitle'))),
          ),
          h('div', { className: 'gws-pools' },
            stats.pools.map(pool => {
              const cap = pool.hardPity
              const pct = cap ? Math.max(0, Math.min(100, Math.round((pool.pity5 / cap) * 100))) : 0
              const lower = pool.pity5LowerBound
              const remaining = cap !== null && cap !== undefined ? Math.max(0, cap - pool.pity5) : null
              const title = poolLabel(t, pool.key)
              const last = pool.lastFive
              const splitText = pool.key === 'character'
                ? t('pools.characterSplit', { up: pool.featuredFive ?? 0, standard: pool.standardFive ?? 0 })
                : pool.key === 'weapon'
                  ? t('pools.weaponSplit', { up: pool.featuredFive ?? 0, standard: pool.standardFive ?? 0 })
                  : null
              return h('article', { className: 'gws-pool', key: pool.key },
                h('div', { className: 'gws-pool-head' },
                  h('div', { className: 'gws-pool-title' }, title),
                  h('div', { className: 'gws-pool-total' }, t('kpi.total') + ' ' + formatNumber(pool.total, lang)),
                ),
                h('div', { className: 'gws-pool-hint' }, pool.key === 'character' ? t('pools.characterHint') : pool.key === 'novice' ? t('pools.noviceHint') : ''),
                h('div', { className: 'gws-pool-pity-row' },
                  h('div', { className: 'gws-pool-caption' }, t('pools.pityCaption')),
                  h('div', { className: 'gws-pool-pity' },
                    lower ? h('span', null, '≥ ') : null,
                    formatNumber(pool.pity5, lang),
                    cap !== null && cap !== undefined ? h('span', null, ` / ${cap}`) : null,
                  ),
                ),
                cap !== null && cap !== undefined
                  ? h('div', { className: 'gws-pool-pity-rule' },
                      h('div', { className: 'gws-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': cap, 'aria-valuenow': pool.pity5, 'aria-label': t('pools.progressAria', { pool: title, pity: pool.pity5, cap }) },
                        h('div', { className: 'gws-progress-fill', style: { width: `${pct}%` } }),
                      ),
                      h('div', { className: 'gws-pool-pity-note' },
                        lower
                          ? t('pools.lowerBound', { n: pool.pity5 })
                          : t('pools.remaining', { cap, remaining }),
                      ),
                    )
                  : h('div', { className: 'gws-pool-pity-note' }, lower ? t('pools.lowerBound', { n: pool.pity5 }) : ''),
                h('div', { className: 'gws-pool-counts' }, t('pools.counts', { five: pool.five, four: pool.four, total: pool.total })),
                splitText ? h('div', { className: 'gws-pool-split' }, splitText) : null,
                last ? h('div', { className: 'gws-pool-last' },
                  h('span', { className: 'gws-pool-last-label' }, t('pools.lastFiveLabel')),
                  h('span', { className: 'gws-pool-last-name' }, last.name),
                  h('span', { className: 'gws-pool-last-meta' }, ` · ${displayWishTime(last.time)} · ${last.lowerBound ? t('pools.pullsAtLeast', { n: last.pulls }) : t('five.pulls', { n: last.pulls })}`),
                ) : null,
              )
            }),
          ),
        ),

        characterPool
          ? h(FiveSplitSection, {
              t,
              id: 'gws-character-five-title',
              title: t('characterFive.title'),
              subtitle: t('characterFive.subtitle'),
              pool: characterPool,
              featuredItems: featuredCharacterFives,
              standardItems: standardCharacterFives,
              lang,
              featuredLabels: {
                title: t('characterFive.featured'),
                note: t('characterFive.featuredNote'),
                empty: t('characterFive.emptyFeatured'),
                count: t('characterFive.count', { n: featuredCharacterFives.length }),
              },
              standardLabels: {
                title: t('characterFive.standard'),
                note: t('characterFive.standardNote'),
                empty: t('characterFive.emptyStandard'),
                count: t('characterFive.count', { n: standardCharacterFives.length }),
              },
              avgPityLabel: t('characterFive.avgPity'),
              avgUpLabel: t('characterFive.avgUp'),
              icons,
            })
          : null,

        weaponPool
          ? h(FiveSplitSection, {
              t,
              id: 'gws-weapon-five-title',
              title: t('weaponFive.title'),
              subtitle: t('weaponFive.subtitle'),
              pool: weaponPool,
              featuredItems: featuredWeaponFives,
              standardItems: standardWeaponFives,
              lang,
              featuredLabels: {
                title: t('weaponFive.featured'),
                note: t('weaponFive.featuredNote'),
                empty: t('weaponFive.emptyFeatured'),
                count: t('weaponFive.count', { n: featuredWeaponFives.length }),
              },
              standardLabels: {
                title: t('weaponFive.standard'),
                note: t('weaponFive.standardNote'),
                empty: t('weaponFive.emptyStandard'),
                count: t('weaponFive.count', { n: standardWeaponFives.length }),
              },
              avgPityLabel: t('weaponFive.avgPity'),
              avgUpLabel: t('weaponFive.avgUp'),
              icons,
            })
          : null,

        h('section', { className: 'gws-page-section', 'aria-labelledby': 'gws-five-title' },
          h('div', { className: 'gws-section-head' },
            h('div', null, h('h2', { id: 'gws-five-title' }, t('five.title')), h('p', null, t('five.subtitle'))),
            h('div', { className: 'gws-chips', role: 'group', 'aria-label': t('five.filterLabel') },
              h('button', { type: 'button', className: 'gws-chip', 'aria-pressed': selectedPool === 'all', onClick: () => pickPool('all') }, t('five.filterAll')),
              stats.pools.map(pool => h('button', {
                key: pool.key, type: 'button', className: 'gws-chip',
                'aria-pressed': selectedPool === pool.key, onClick: () => pickPool(pool.key),
              }, poolLabel(t, pool.key))),
            ),
          ),
          h('div', { className: 'gws-five-layout' },
            h('div', { className: 'gws-chart-card' },
              h('div', { className: 'gws-barcard-head' },
                h('div', null,
                  h('h3', null, t('five.distributionTitle')),
                  h('p', { className: 'gws-chart-sub' }, t('five.distributionSub')),
                ),
                h('span', { className: 'gws-chart-count' }, t('five.intervalCount', { n: stats.overall.exactFiveIntervals })),
              ),
              hasPreciseIntervals
                ? h('div', { className: 'gws-bars', role: 'list', 'aria-label': t('five.distributionAria', { n: stats.overall.exactFiveIntervals }) },
                    stats.pityBuckets.map(bucket => h('div', {
                      className: 'gws-bar-col', key: bucket.from,
                      role: 'listitem', tabIndex: 0, title: t('five.bucketAria', bucket),
                      'aria-label': t('five.bucketAria', bucket),
                    },
                      h('span', { className: 'gws-bar-value', 'aria-hidden': 'true' }, bucket.count > 0 ? formatNumber(bucket.count, lang) : ''),
                      h('div', { className: 'gws-bar-track', 'aria-hidden': 'true' },
                        h('div', { className: 'gws-bar', style: { height: `${bucket.count > 0 ? Math.max(4, Math.round((bucket.count / maxBucket) * 100)) : 0}%` } }),
                      ),
                      h('span', { className: 'gws-bar-label', 'aria-hidden': 'true' }, `${bucket.from}–${bucket.to}`),
                    )),
                  )
                : h('div', { className: 'gws-empty-chart' }, t('five.distributionEmpty')),
            ),
            h('div', { className: 'gws-five-list-card' },
              h('div', { className: 'gws-five-list-head' },
                h('h3', null, t('five.listTitle')),
                h('span', { className: 'gws-small' }, formatNumber(visibleFives.length, lang)),
              ),
              visibleFives.length === 0
                ? h('div', { className: 'gws-empty-list' }, t('five.empty'))
                : h('ul', { className: 'gws-five-list', 'aria-label': t('five.listTitle') },
                    visibleFives.map(item => {
                      const groupText = (item.pool === 'character' || item.pool === 'weapon') && item.group
                        ? `${item.group === 'featured' ? t('five.kindFeatured') : (item.pool === 'character' ? t('five.kindStandard') : t('five.kindStandardWeapon'))} · `
                        : ''
                      const icon = itemIconUrl(icons, item.name)
                      return h('li', { className: 'gws-five-row', key: item.id },
                        h('span', { className: 'gws-five-glyph', 'aria-hidden': 'true' },
                          icon
                            ? h('img', { src: icon, alt: '', loading: 'lazy', decoding: 'async', draggable: false })
                            : h(StarGlyph, { size: 14 }),
                        ),
                        h('div', { className: 'gws-five-main' },
                          h('div', { className: 'gws-five-name' }, item.name),
                          h('div', { className: 'gws-five-meta' }, `${groupText}${poolLabel(t, item.pool)} · ${itemTypeLabel(t, item.itemType)} · ${displayWishTime(item.time)}`),
                        ),
                        h('div', {
                          className: `gws-five-pulls${item.lowerBound ? ' gws-five-pulls-lower' : ''}`,
                          title: item.lowerBound ? t('five.lowerBoundHint', { n: item.pulls }) : undefined,
                        }, item.lowerBound ? t('five.pullsAtLeast', { n: item.pulls }) : t('five.pulls', { n: item.pulls })),
                      )
                    }),
                  ),
            ),
          ),
        ),

        h('section', { className: 'gws-card gws-notes', 'aria-labelledby': 'gws-notes-title' },
          h('h2', { id: 'gws-notes-title' }, t('notes.title')),
          h('ul', null,
            h('li', null, t('notes.official')),
            h('li', null, t('notes.retention')),
            h('li', null, t('notes.lowerBound')),
            h('li', null, t('notes.noThirdParty')),
          ),
        ),
      )
    }

    function ConnectForm({ t, busy, autoDiscoverSupported, onConnect, onDiscover }) {
      const inputId = useId()
      const [link, setLink] = useState('')
      const [reveal, setReveal] = useState(false)
      const locked = Boolean(busy)

      async function submit(event) {
        event.preventDefault()
        if (!link.trim() || locked) return
        const ok = await onConnect(link)
        if (ok) {
          setLink('')
          setReveal(false)
        }
      }

      return h('div', { className: 'gws-connect' },
        autoDiscoverSupported
          ? h('div', { className: 'gws-connect-main' },
              h(Button, { kind: 'primary', block: true, busy: busy === 'discover', disabled: locked, onClick: onDiscover },
                busy === 'discover' ? t('connect.discovering') : t('connect.discover'),
              ),
              h('p', { className: 'gws-small gws-discover-note' }, t('connect.discoverNote')),
            )
          : h('p', { className: 'gws-small' }, t('connect.noAuto')),
        h('div', { className: 'gws-or' }, h('span', null, t('connect.or'))),
        h('form', { className: 'gws-connect-main', onSubmit: submit },
          h('div', null,
            h('label', { className: 'gws-field-label', htmlFor: inputId }, t('connect.pasteLabel')),
            h('div', { className: 'gws-input-row' },
              h('input', {
                id: inputId, className: 'gws-input', type: reveal ? 'text' : 'password',
                value: link, placeholder: t('connect.placeholder'), autoComplete: 'off',
                spellCheck: false, disabled: locked, onChange: event => setLink(event.target.value),
              }),
              h('button', {
                type: 'button', className: 'gws-btn gws-btn-quiet', disabled: !link || locked,
                onClick: () => setReveal(value => !value), 'aria-pressed': reveal,
              }, reveal ? t('connect.hide') : t('connect.show')),
            ),
          ),
          h(Button, { type: 'submit', kind: 'primary', block: true, busy: busy === 'connect', disabled: locked || !link.trim() },
            busy === 'connect' ? t('connect.connecting') : t('connect.connect'),
          ),
          h('p', { className: 'gws-small gws-privacy-line' }, t('connect.privacy')),
        ),
        h('details', { className: 'gws-help' },
          h('summary', null, t('connect.helpTitle')),
          h('div', { className: 'gws-help-body' },
            h('p', null, t('connect.help1')),
            h('p', null, t('connect.help2')),
            h('p', null, t('connect.help3')),
          ),
        ),
      )
    }

    function Onboarding({ t, view, busy, onConnect, onDiscover, onDemo }) {
      const step2BodyKey = view.autoDiscoverSupported === false
        ? 'onboarding.step2BodyNoAuto'
        : 'onboarding.step2Body'
      const steps = [
        ['onboarding.step1Title', 'onboarding.step1Body'],
        ['onboarding.step2Title', step2BodyKey],
        ['onboarding.step3Title', 'onboarding.step3Body'],
      ]
      return h('section', { className: 'gws-onboarding', 'aria-labelledby': 'gws-onboarding-title' },
        h('div', { className: 'gws-card' },
          h('h2', { id: 'gws-onboarding-title' }, t('onboarding.title')),
          h('p', { className: 'gws-onboarding-intro' }, t('onboarding.subtitle')),
          h('ol', { className: 'gws-steps' },
            steps.map(([titleKey, bodyKey], index) => h('li', { className: 'gws-step', key: titleKey },
              h('div', { className: 'gws-step-num', 'aria-hidden': 'true' }, index + 1),
              h('div', { className: 'gws-step-title' }, t(titleKey)),
              h('div', { className: 'gws-step-body' }, t(bodyKey)),
            )),
          ),
          h(ConnectForm, { t, busy, autoDiscoverSupported: view.autoDiscoverSupported !== false, onConnect, onDiscover }),
        ),
        h('aside', { className: 'gws-card' },
          h('h3', null, t('onboarding.securityTitle')),
          h('ul', { className: 'gws-check-list' },
            ['onboarding.security1', 'onboarding.security2', 'onboarding.security3'].map(key => h('li', { key },
              h('span', { className: 'gws-check-mark', 'aria-hidden': 'true' }, '✓'),
              h('span', null, t(key)),
            )),
          ),
          h('div', { className: 'gws-demo-box' },
            h('p', null, t('onboarding.demoPrompt')),
            h('p', null, t('onboarding.demoNote')),
            h(Button, { busy: busy === 'demo', disabled: !!busy, onClick: onDemo }, busy === 'demo' ? t('demo.loading') : t('demo.start')),
          ),
        ),
      )
    }

    function ManageModal({ t, state, busy, jobRunning, actionError, onClose, onConnect, onDiscover, onDisconnect, onDeleteAccount }) {
      const dialogRef = useRef(null)
      const closeRef = useRef(onClose)
      closeRef.current = onClose
      const activeAccount = state.active?.account || null
      const locked = Boolean(busy) || jobRunning

      useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        const previous = document.activeElement
        const getFocusable = () => Array.from(dialog.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [href], [tabindex]:not([tabindex="-1"])',
        )).filter(node => node.offsetParent !== null)
        const first = getFocusable()[0]
        const preferred = dialog.querySelector('input:not([disabled]), select:not([disabled])')
        if (preferred) preferred.focus()
        else if (first) first.focus()
        else dialog.focus()
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            closeRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const list = getFocusable()
          if (!list.length) {
            event.preventDefault()
            dialog.focus()
            return
          }
          const firstNode = list[0]
          const lastNode = list[list.length - 1]
          if (!dialog.contains(document.activeElement)) {
            event.preventDefault()
            ;(event.shiftKey ? lastNode : firstNode).focus()
          } else if (event.shiftKey && document.activeElement === firstNode) {
            event.preventDefault()
            lastNode.focus()
          } else if (!event.shiftKey && document.activeElement === lastNode) {
            event.preventDefault()
            firstNode.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          if (previous && typeof previous.focus === 'function') {
            // The page behind the dialog becomes non-inert after React commits
            // the close, so wait one task before restoring the invoker focus.
            setTimeout(() => {
              if (previous.isConnected !== false) previous.focus()
            }, 0)
          }
        }
      }, [])

      function confirmAndDisconnect() {
        if (locked) return
        if (window.confirm(t('manage.disconnectConfirm'))) onDisconnect()
      }

      function confirmAndDelete() {
        if (locked || !activeAccount) return
        if (window.confirm(t('manage.deleteAccountConfirm'))) onDeleteAccount(activeAccount.id)
      }

      return h('div', {
        className: 'gws-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget) closeRef.current() },
      },
        h('div', {
          className: 'gws-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': MODAL_TITLE_ID,
          ref: dialogRef, tabIndex: -1,
        },
          h('div', { className: 'gws-modal-head' },
            h('div', null,
              h('h2', { id: MODAL_TITLE_ID }, t('manage.title')),
              h('p', null, t('manage.subtitle')),
            ),
            h('button', { type: 'button', className: 'gws-icon-btn', onClick: onClose, 'aria-label': t('common.close') }, '×'),
          ),
          actionError ? h('div', { className: 'gws-alert gws-alert-error', role: 'alert' }, h('div', { className: 'gws-alert-body' }, errorText(t, actionError))) : null,
          h('section', { className: 'gws-modal-section' },
            h('h3', null, t('manage.connectTitle')),
            h(ConnectForm, { t, busy, autoDiscoverSupported: state.autoDiscoverSupported !== false, onConnect, onDiscover }),
          ),
          h('section', { className: 'gws-modal-section' },
            h('h3', null, t('manage.credentialTitle')),
            h('p', null, state.credentialConfigured ? t('manage.credentialReady') : t('manage.credentialMissing')),
            state.credentialConfigured
              ? h('div', { className: 'gws-modal-actions' },
                  h(Button, { kind: 'danger', disabled: locked, onClick: confirmAndDisconnect, busy: busy === 'disconnect' }, t('manage.disconnect')),
                )
              : null,
          ),
          h('section', { className: 'gws-modal-section' },
            h('h3', null, t('manage.archiveTitle')),
            activeAccount
              ? h(React.Fragment, null,
                  h('div', { className: 'gws-modal-account' },
                    h('span', null, `${t('manage.currentAccount')} · ${t('account.uid', { uid: activeAccount.uidMasked || '••••' })}`),
                    h('span', { className: 'gws-muted' }, serverLabel(t, activeAccount)),
                  ),
                  h('p', null, t('notes.retention')),
                  h('div', { className: 'gws-modal-actions' },
                    h(Button, { kind: 'danger', disabled: locked, onClick: confirmAndDelete, busy: busy === 'delete' }, t('manage.deleteAccount')),
                  ),
                )
              : h('p', null, t('manage.noArchive')),
          ),
        ),
      )
    }

    function WishStatsPage(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [demo, setDemo] = useState(null)
      const [loadError, setLoadError] = useState(null)
      const [pollError, setPollError] = useState(null)
      const [actionError, setActionError] = useState(null)
      const [busy, setBusy] = useState('')
      const [modalOpen, setModalOpen] = useState(false)
      const [dismissedJob, setDismissedJob] = useState('')
      const [icons, setIcons] = useState(null)
      const csrfRef = useRef('')
      const pollBusyRef = useRef(false)
      const backgroundRef = useRef(null)
      const view = demo || state
      const job = view?.job || { status: 'idle' }
      const jobKey = job.status === 'running' ? job.startedAt : job.finishedAt || job.status
      const linkedAccount = (view?.accounts || []).find(item => item.id === view.credentialAccountId) || null
      const credentialAccount = linkedAccount || (view?.credentialAccountId && view?.credentialUidMasked
        ? { id: view.credentialAccountId, uidMasked: view.credentialUidMasked }
        : null)

      useEffect(() => {
        if (backgroundRef.current) backgroundRef.current.inert = modalOpen
      }, [modalOpen])

      const acceptState = useCallback(next => {
        setState(next)
        if (next && next.csrfToken) csrfRef.current = next.csrfToken
      }, [])

      const loadState = useCallback(async () => {
        try {
          const next = await getJson('state')
          acceptState(next)
          setLoadError(null)
        } catch (error) {
          setLoadError(error?.code || 'client-network')
        }
      }, [acceptState])

      useEffect(() => {
        let cancelled = false
        getJson('state').then(next => {
          if (cancelled) return
          acceptState(next)
          setLoadError(null)
        }).catch(error => {
          if (!cancelled) setLoadError(error?.code || 'client-network')
        })
        return () => { cancelled = true }
      }, [acceptState])

      useEffect(() => {
        let cancelled = false
        getJson('icons').then(data => {
          if (!cancelled) setIcons(data.icons || {})
        }).catch(() => {})
        return () => { cancelled = true }
      }, [])

      useEffect(() => {
        if (!state || demo || state.job?.status !== 'running') return
        let cancelled = false
        const timer = setInterval(async () => {
          if (pollBusyRef.current) return
          pollBusyRef.current = true
          try {
            const next = await getJson('state')
            if (!cancelled) {
              acceptState(next)
              setPollError(null)
            }
          } catch (error) {
            if (!cancelled) setPollError(error?.code || 'client-network')
          } finally {
            pollBusyRef.current = false
          }
        }, 1200)
        return () => {
          cancelled = true
          clearInterval(timer)
        }
      }, [state?.job?.status, demo, acceptState])

      async function postAction(action, body, tag) {
        if (busy) return false
        setBusy(tag || action)
        setActionError(null)
        setPollError(null)
        try {
          const data = await postJson(action, csrfRef.current, body || {})
          if (!data || data.ok !== true) {
            const error = data?.error || { code: 'unknown' }
            setActionError(error)
            if (error.code === 'csrf') loadState()
            return false
          }
          setDemo(null)
          acceptState(data)
          return true
        } catch (error) {
          setActionError(error?.code ? error : { code: 'client-network' })
          return false
        } finally {
          setBusy('')
        }
      }

      async function enterDemo() {
        if (busy) return
        setBusy('demo')
        setActionError(null)
        try {
          const data = await getJson('demo')
          setDemo(data)
          if (data.csrfToken) csrfRef.current = data.csrfToken
          setModalOpen(false)
        } catch (error) {
          setActionError(error?.code ? error : { code: 'client-network' })
        } finally {
          setBusy('')
        }
      }

      async function handleConnect(link) {
        const ok = await postAction('connect', { link }, 'connect')
        if (ok) setModalOpen(false)
        return ok
      }

      async function handleDiscover() {
        const ok = await postAction('discover', {}, 'discover')
        if (ok) setModalOpen(false)
        return ok
      }

      async function handleRefresh() {
        await postAction('refresh', {}, 'refresh')
      }

      async function handleSelectAccount(accountId) {
        await postAction('select-account', { accountId }, 'select')
      }

      async function handleDisconnect() {
        const ok = await postAction('disconnect', {}, 'disconnect')
        return ok
      }

      async function handleDeleteAccount(accountId) {
        await postAction('delete-account', { accountId }, 'delete')
      }

      const openManage = () => { setActionError(null); setModalOpen(true) }
      const closeModal = useCallback(() => setModalOpen(false), [])
      const exitDemo = () => { setDemo(null); setActionError(null) }
      const jobRunning = job.status === 'running'

      return h('div', { className: 'gws-page' },
        h('style', null, CSS),
        h('div', {
          className: 'gws-container', ref: backgroundRef,
          'aria-hidden': modalOpen ? 'true' : undefined,
        },
          h(PageHeader, {
            t, view, isDemo: Boolean(demo), busy, jobRunning,
            onRefresh: handleRefresh, onOpenManage: openManage,
            onConnect: openManage, onExitDemo: exitDemo,
            syncAccount: credentialAccount,
          }),
          actionError
            ? h(Alert, { tone: 'error', onDismiss: () => setActionError(null), dismissLabel: t('common.dismiss') }, errorText(t, actionError))
            : null,
          pollError && jobRunning
            ? h(Alert, { tone: 'warn' }, errorText(t, { code: pollError }))
            : null,
          view && view.storageReady === false
            ? h(Alert, { tone: 'error' }, t('error.storage-unavailable'))
            : null,
          view && job.status !== 'idle' && dismissedJob !== jobKey
            ? h(JobBanner, {
                t, job,
                onDismiss: () => setDismissedJob(jobKey),
                onReconnect: () => { setActionError(null); setModalOpen(true) },
              })
            : null,
          !view
            ? (loadError
                ? h('div', { className: 'gws-card', style: { textAlign: 'center', padding: '36px 20px' } },
                    h('p', { className: 'gws-muted' }, errorText(t, { code: loadError })),
                    h('div', { style: { marginTop: 12 } }, h(Button, { kind: 'primary', onClick: loadState }, t('common.retry'))),
                  )
                : h(Loading, { t }))
            : view.active
              ? h(Dashboard, {
                  t, view, busy, isDemo: Boolean(demo),
                  onDemo: enterDemo, onSelectAccount: handleSelectAccount, icons,
                })
              : h(Onboarding, {
                  t, view, busy: busy || (jobRunning ? 'job' : ''),
                  onConnect: handleConnect, onDiscover: handleDiscover, onDemo: enterDemo,
                }),
          h('footer', { className: 'gws-footer' }, t('footer.disclaimer')),
        ),
        modalOpen && state
          ? h(ManageModal, {
              t, state, busy: busy || (jobRunning ? 'job' : ''), jobRunning, actionError, onClose: closeModal,
              onConnect: handleConnect, onDiscover: handleDiscover,
              onDisconnect: handleDisconnect, onDeleteAccount: handleDeleteAccount,
            })
          : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }))
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, WishStatsPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 30, locale: NS,
          label: () => t('nav.label'),
        }, NavIcon))
      },
    }
  },
})
