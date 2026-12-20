const assert = require('assert')
const fs = require('fs')
const path = require('path')
const {
  CATEGORY_ORDER,
  CATEGORY_META,
  groupByCategory,
  volumeAnchorId,
  getArticle
} = require('../data/learning')
const { listGuaDian, filterGuaDian } = require('../data/guaci')

function testVolumeAnchors() {
  assert.deepStrictEqual(
    CATEGORY_ORDER,
    ['开宗', '易理', '象数', '卜卦', '排盘', '断卦', '梅花', '附录'],
    '八卷顺序被改动'
  )
  const groups = groupByCategory()
  assert.strictEqual(groups.length, 8, '目录卷数不是八卷')
  const ids = groups.map((grp) => grp.anchorId)
  assert.deepStrictEqual(
    ids,
    ['learn-vol-1', 'learn-vol-2', 'learn-vol-3', 'learn-vol-4', 'learn-vol-5', 'learn-vol-6', 'learn-vol-7', 'learn-vol-8'],
    '八卷锚点 id 不稳定'
  )
  assert.strictEqual(new Set(ids).size, 8, '八卷锚点 id 不唯一')
  groups.forEach((grp, idx) => {
    const meta = CATEGORY_META[grp.category]
    assert.ok(meta, `${grp.category} 缺少 CATEGORY_META`)
    assert.strictEqual(grp.vol, meta.vol, `${grp.category} 卷号不一致`)
    assert.strictEqual(grp.anchorId, volumeAnchorId(grp.category))
    assert.strictEqual(grp.anchorId, `learn-vol-${idx + 1}`)
    assert.ok(grp.items.length > 0, `${grp.category} 没有篇目`)
  })
}

function testPreviewJumpMarkup() {
  const files = [
    'pages/learn/learn.wxml',
    'preview/app-preview.js',
    'preview/liuyao-standalone.html'
  ]
  files.forEach((rel) => {
    const text = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8')
    assert.match(text, /八卷跳转/, `${rel} 缺少八卷跳转`)
    assert.match(text, /anchorId|learn-vol-/, `${rel} 缺少卷锚点`)
    assert.match(text, /vol-nav/, `${rel} 缺少卷导航`)
  })
}

function testGuaDianCatalog() {
  const groups = groupByCategory()
  const xiangshu = groups.find((grp) => grp.category === '象数')
  assert.ok(xiangshu, '卷三象数缺失')
  const ids = xiangshu.items.map((item) => item.id)
  const titles = groups.flatMap((grp) => (grp.items || []).map((item) => item.title))
  const dianTitles = titles.filter((title) => title === '六十四卦卦典')
  assert.strictEqual(dianTitles.length, 0, '卷三/目录不应再列出六十四卦卦典（改走横幅单一入口）')
  assert.ok(!ids.includes('gua-dian'), 'gua-dian 不应出现在卷三列表')
  assert.ok(!ids.includes('guadian-catalog'), 'guadian-catalog 不应出现在卷三列表')
  assert.ok(ids.includes('liushisi-gua'), '缺少六十四卦略说')

  const article = getArticle('gua-dian')
  assert.ok(article, 'getArticle(gua-dian) 失败')
  assert.strictEqual(article.kind, 'gua-dian')
  assert.strictEqual(article.title, '六十四卦卦典')
  assert.ok(article.hiddenFromCatalog, 'gua-dian 应收进横幅，不占目录行')
  assert.ok(article.blocks && article.blocks.length >= 3, '卦典引言过短')

  const list = listGuaDian()
  assert.strictEqual(list.length, 64, '卦典不是六十四卦')
  assert.strictEqual(list[0].alias, '乾')
  assert.strictEqual(list[29].alias, '离')
  assert.strictEqual(list[30].alias, '咸')
  assert.strictEqual(list[63].alias, '未济')
  list.forEach((g) => {
    assert.ok(g.guaci, `${g.alias} 缺卦辞`)
    assert.strictEqual(g.yaoci.length, 6, `${g.alias} 爻辞不是六条`)
    assert.ok(g.nameWhy, `${g.alias} 缺取象释名`)
    assert.ok((g.yaoRows || []).every((row) => row.explain && row.explain.length >= 120 && /所处位置/.test(row.explain) && /人生指导/.test(row.explain)), `${g.alias} 爻辞详解缺失`)
    assert.ok(g.palace, `${g.alias} 缺八宫`)
    assert.strictEqual(g.yaoRows.length, 6)
  })
  const qianHits = filterGuaDian(list, { query: '潜龙' })
  assert.ok(qianHits.some((g) => g.alias === '乾'), '检索爻辞/释名未命中乾')
  const shang = filterGuaDian(list, { part: '上经' })
  const xia = filterGuaDian(list, { part: '下经' })
  assert.strictEqual(shang.length, 30)
  assert.strictEqual(xia.length, 34)
  const qianGong = filterGuaDian(list, { palace: '乾' })
  assert.strictEqual(qianGong.length, 8, '乾宫应为八卦')

  const palaceEntry = getArticle('guadian-catalog')
  assert.ok(palaceEntry, '缺少八宫卦典总图入口 guadian-catalog')
  assert.strictEqual(palaceEntry.openPage, 'guadian')
  assert.ok(palaceEntry.hiddenFromCatalog, '八宫总图入口不应重复出现在卷三')
  assert.ok(getArticle('jingfang-bagong'), '缺少京房八宫详解')
  assert.ok(getArticle('liushisi-fengong'), '缺少六十四卦分宫一览')

  const previewFiles = [
    'preview/app-preview.js',
    'preview/liuyao-standalone.html',
    'pages/learn-detail/learn-detail.wxml'
  ]
  previewFiles.forEach((rel) => {
    const text = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8')
    assert.match(text, /gua-dian|gd-card|listGuaDian/, `${rel} 未接入卦典浏览`)
  })

  const learnUi = [
    'pages/learn/learn.wxml',
    'preview/app-preview.js'
  ]
  learnUi.forEach((rel) => {
    const text = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8')
    assert.match(text, /openGuadianBanner|openGuadian/, `${rel} 缺少卦典横幅入口`)
    const listing = text.match(/gb-title">六十四卦卦典/g) || []
    assert.strictEqual(listing.length, 1, `${rel} 六十四卦卦典横幅应只出现一次`)
  })
}

testVolumeAnchors()
testPreviewJumpMarkup()
testGuaDianCatalog()
console.log('learn-catalog: all checks passed')
