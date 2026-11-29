import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createPinia, setActivePinia } from 'pinia'
import SwaggerBootstrapUi from '../src/core/Knife4jAsync.js'
import KUtils from '../src/core/utils.js'
import { getTsInterfaceDeclaration } from '../src/core/ScriptGenerator.js'
import markdownSingleText from '../src/components/officeDocument/markdownSingleTransform.js'
import { findComponentsByPath } from '../src/components/utils/Knife4jUtils.js'
import { messages, SUPPORTED_LANGUAGES } from '../src/lang/index.js'
import { getDocumentVueTemplates as getZhHtmlTemplate } from '../src/components/officeDocument/officeDocTemplate.js'
import { getDocumentVueTemplatesUS as getEnHtmlTemplate } from '../src/components/officeDocument/officeDocTemplateUS.js'

const failures = []

function check(name, fn) {
  try {
    fn()
  } catch (error) {
    failures.push(`[FAIL] ${name}: ${error.message}`)
  }
}

// 1. Authorize table customRender must follow Ant Design Vue 4 ({ text, record, index }) signature.
for (const lang of SUPPORTED_LANGUAGES) {
  check(`authHeaderColumns customRender (${lang})`, () => {
    const column = messages[lang].table.authHeaderColumns[0]
    const rendered = column.customRender({
      text: 'api_key',
      record: { key: 'api_key', type: 'apiKey' },
      index: 0,
    })
    assert.equal(rendered, 'api_key(apiKey)')
  })
}

// 2. readOpenApiSpeciOAS2 must collect direct and transitive $ref definitions.
check('readOpenApiSpeciOAS2 extracts direct and nested definitions', () => {
  const swaggerData = {
    definitions: {
      Order: {
        type: 'object',
        properties: {
          pet: { $ref: '#/definitions/Pet' },
        },
      },
      Pet: {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      },
      Unused: {
        type: 'object',
        properties: { id: { type: 'integer' } },
      },
    },
  }
  const apiInfo = {
    parameters: [{ name: 'body', in: 'body', schema: { $ref: '#/definitions/Order' } }],
  }
  const defs = SwaggerBootstrapUi.prototype.readOpenApiSpeciOAS2(apiInfo, swaggerData)
  assert.deepEqual(Object.keys(defs).sort(), ['Order', 'Pet'])
})

// 3. Offline HTML export templates run Vue 2 + AntDV 1.x and must preserve scopedSlots.
for (const [label, render] of [
  ['officeDocTemplate.js (zh)', getZhHtmlTemplate],
  ['officeDocTemplateUS.js (en)', getEnHtmlTemplate],
]) {
  check(`${label} preserves AntDV 1.x scopedSlots`, () => {
    const html = render('Demo', '', '{}')
    for (const slotName of ['typeTemplate', 'requireTemplate', 'datatypeTemplate', 'descriptionTemplate']) {
      assert.match(html, new RegExp(`scopedSlots\\s*:\\s*\\{\\s*customRender\\s*:\\s*["']${slotName}["']\\s*\\}`), `missing scopedSlots for ${slotName}`)
    }
  })
}

// 4. SFC migration regression contracts (Vue 3 / AntDV 4 / vue-i18n 11).
async function readSrc(relPath) {
  return readFile(new URL(`../src/${relPath}`, import.meta.url), 'utf8')
}

const [
  globalParametersSrc,
  debugSrc,
  debugResponseSrc,
  settingsSrc,
  onlineDocumentSrc,
  globalHeaderSrc,
  basicLayoutSrc,
  contextMenuSrc,
  editorScriptSrc,
  editorShowSrc,
  editorDebugShowSrc,
  openApiSrc,
] = await Promise.all([
  readSrc('views/settings/GlobalParameters.vue'),
  readSrc('views/api/Debug.vue'),
  readSrc('views/api/DebugResponse.vue'),
  readSrc('views/settings/Settings.vue'),
  readSrc('views/api/OnlineDocument.vue'),
  readSrc('components/GlobalHeader/index.vue'),
  readSrc('layouts/BasicLayout.vue'),
  readSrc('components/common/ContextMenu.vue'),
  readSrc('views/api/EditorScript.vue'),
  readSrc('views/api/EditorShow.vue'),
  readSrc('views/api/EditorDebugShow.vue'),
  readSrc('views/api/OpenApi.vue'),
])

check('GlobalParameters.vue uses dataIndex value/in, AntDV4 danger button and record-based type change', () => {
  assert.doesNotMatch(globalParametersSrc, /column\.dataIndex\s*===\s*['"](?:paramContentLabel|paramTypeLable)['"]/)
  assert.match(globalParametersSrc, /column\.dataIndex\s*===\s*['"]value['"]/)
  assert.match(globalParametersSrc, /column\.dataIndex\s*===\s*['"]in['"]/)
  assert.doesNotMatch(globalParametersSrc, /option\.data\.attrs/)
  assert.doesNotMatch(globalParametersSrc, /type="danger"/)
  assert.doesNotMatch(globalParametersSrc, /icon="delete"/)
})

check('Debug.vue fixes enum bindings, formType defaultValue, rawFormData #bodyCell and removes Vue2 option.context', () => {
  assert.doesNotMatch(debugSrc, /option(?:\[0\])?\.context\.\$attrs/)
  assert.doesNotMatch(debugSrc, /:defaultValue="record\.name \+ '-' \+ record\.id"/)
  assert.match(debugSrc, /:defaultValue="record\.type \+ '-' \+ record\.id"/)
  assert.doesNotMatch(debugSrc, /:defaultValue="record\.text"/)
  assert.doesNotMatch(debugSrc, /:defaultValue="record\.type"\s+:data-key/)
  assert.doesNotMatch(debugSrc, /#urlFormName|#urlFormValue/)
})

check('DebugResponse.vue uses imported ant-design-vue message instead of this.$message', () => {
  assert.doesNotMatch(debugResponseSrc, /\.\$message\b/)
})

check('Settings.vue uses useI18n messages instead of this.$i18n.messages[...]', () => {
  assert.doesNotMatch(settingsSrc, /this\.\$i18n\.messages\[/)
})

check('OnlineDocument.vue uses Pinia knife4jModels instead of $Knife4jModels', () => {
  const withoutLineComments = onlineDocumentSrc.replace(/^\s*\/\/.*$/gm, '')
  assert.doesNotMatch(withoutLineComments, /\.\$Knife4jModels\b/)
})

check('GlobalHeader clearLocalCache calls localStore.clear()', () => {
  assert.match(globalHeaderSrc, /localStore\.clear\(\)/)
})

check('BasicLayout.vue restores tab pagekey, avoids invalid Menu collapsed/inlineCollapsed under Sider and fixes childrenEmitMethod dispatch', () => {
  assert.match(basicLayoutSrc, /:pagekey="pane\.key"/)
  const menuTagMatch = basicLayoutSrc.match(/<a-menu\b[^>]*>/)
  assert.ok(menuTagMatch, 'expected <a-menu> tag in BasicLayout.vue')
  assert.doesNotMatch(menuTagMatch[0], /:collapsed=|inlineCollapsed=/)
  assert.doesNotMatch(basicLayoutSrc, /state\[type\]\(data\)/)
})

check('ContextMenu.vue maps menu item icons instead of hardcoded AlipayCircleOutlined', () => {
  assert.doesNotMatch(contextMenuSrc, /AlipayCircleOutlined/)
  assert.match(contextMenuSrc, /CaretLeftOutlined/)
  assert.match(contextMenuSrc, /CaretRightOutlined/)
  assert.match(contextMenuSrc, /CloseCircleOutlined/)
})

check('Ace editors use update:value v-model contract and valid Ace module URLs/modes', () => {
  assert.match(editorScriptSrc, /@update:value="change"/)
  assert.match(editorScriptSrc, /\$emit\(["']update:value["']/)
  assert.match(editorShowSrc, /@update:value="change"/)
  assert.match(editorShowSrc, /\$emit\(["']update:value["']/)
  assert.doesNotMatch(editorShowSrc, /ace\/ext-language\/tools/)
  assert.doesNotMatch(openApiSrc, /ace\/ext-language\/tools/)
  assert.doesNotMatch(openApiSrc, /setModuleUrl\(['"]ace\/mode\/json['"],\s*modeJson5/)
  assert.match(editorDebugShowSrc, /mode-html/)
  assert.match(editorDebugShowSrc, /\$emit\(["']debugEditorChange["']/)
})

// 5. Batch 2 (P1 + XML serialization) runtime and contract checks.
const [
  oauth2HtmlSrc,
  docHtmlSrc,
  localStoreSrc,
  documentSrc,
  knife4jLessSrc,
  knife4jAsyncSrc,
] = await Promise.all([
  readFile(new URL('../public/oauth/oauth2.html', import.meta.url), 'utf8'),
  readFile(new URL('../doc.html', import.meta.url), 'utf8'),
  readSrc('store/local.js'),
  readSrc('views/api/Document.vue'),
  readSrc('style/knife4j.less'),
  readSrc('core/Knife4jAsync.js'),
])

for (const lang of SUPPORTED_LANGUAGES) {
  check(`i18n doc.example and doc.enumAvalible exist (${lang})`, () => {
    assert.equal(typeof messages[lang].doc.example, 'string')
    assert.ok(messages[lang].doc.example.trim().length > 0)
    assert.equal(typeof messages[lang].doc.enumAvalible, 'string')
    assert.ok(messages[lang].doc.enumAvalible.trim().length > 0)
  })
}

check('KUtils.enumAvalibleLabel uses i18n doc.enumAvalible', () => {
  const rendered = KUtils.enumAvalibleLabel(messages['en-US'], ['A', 'B'], 'Status')
  assert.equal(rendered, `Status,${messages['en-US'].doc.enumAvalible}:A,B`)
})

check('KUtils.appendBasePath applies 60% threshold for mixed custom paths', () => {
  const paths = {
    '/api/users': {},
    '/api/orders': {},
    '/api/items': {},
    '/custom/health': {},
  }
  assert.equal(KUtils.appendBasePath(paths, '/api'), true)
  assert.equal(KUtils.appendBasePath({ '/api/a': {}, '/other/b': {}, '/other/c': {} }, '/api'), false)
})

check('KUtils.jsonToXml serializes nested objects, arrays, Unicode tags and XML entities', () => {
  assert.equal(typeof KUtils.jsonToXml, 'function')
  const xml = KUtils.jsonToXml({ id: 1, name: 'a & <b > c', tags: ['x', 'y'], nested: { ok: true } }, 'Order')
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8" standalone="yes"\?>/)
  assert.match(xml, /<Order>/)
  assert.match(xml, /<id>1<\/id>/)
  assert.match(xml, /<name>a &amp; &lt;b &gt; c<\/name>/)
  assert.match(xml, /<tags>x<\/tags>/)
  assert.match(xml, /<tags>y<\/tags>/)
  assert.match(xml, /<nested>\s*<ok>true<\/ok>\s*<\/nested>/)
  assert.match(xml, /<\/Order>$/)

  const unicodeXml = KUtils.jsonToXml({ 名称: '测试' }, '订单')
  assert.match(unicodeXml, /<订单>\s*<名称>测试<\/名称>\s*<\/订单>/)
})

check('ScriptGenerator emits description block comments when present and omits when absent', () => {
  const withDesc = getTsInterfaceDeclaration(
    {
      type: 'object',
      children: [
        { name: 'id', type: 'integer(int64)', require: true, description: '用户ID' },
        { name: 'code', type: 'string', require: false },
      ],
    },
    'UserParams',
    true
  )
  assert.match(withDesc, /\/\*\s*用户ID\s*\*\//)
  assert.doesNotMatch(withDesc, /undefined/)
})

check('markdownSingleTransform does not duplicate 请求参数 heading', () => {
  const md = markdownSingleText({
    summary: 'Demo',
    showUrl: '/demo',
    methodType: 'GET',
    consumes: ['application/json'],
    produces: ['application/json'],
    description: 'desc',
    reqParameters: [],
    responseCodes: [],
    multipartResponseSchema: false,
    multipData: { data: [], responseBasicType: true, responseText: 'ok' },
  })
  const matches = md.match(/\*\*请求参数\*\*:/g) || []
  assert.equal(matches.length, 1, `expected 1 请求参数 heading, got ${matches.length}`)
})

check('findComponentsByPath resolves both canonical $ paths and legacy - aliases', () => {
  const menuData = [
    {
      key: 'doc-mgr',
      path: '/documentManager',
      children: [
        { key: 'gp', path: '/documentManager/GlobalParameters$my-group' },
        { key: 'ol', path: '/documentManager/OfficelineDocument$my-group' },
      ],
    },
    {
      key: 'md-folder',
      path: '/my-group$0123456789abcdef0123456789abcdef$omd',
      children: [
        { key: 'md-1', path: '/my-group$0123456789abcdef0123456789abcdef$omd/doc-1' },
      ],
    },
  ]
  assert.equal(findComponentsByPath('/documentManager/GlobalParameters$my-group', menuData)?.key, 'gp')
  assert.equal(findComponentsByPath('/documentManager/GlobalParameters-my-group', menuData)?.key, 'gp')
  assert.equal(findComponentsByPath('/documentManager/OfficelineDocument-my-group', menuData)?.key, 'ol')
  assert.equal(findComponentsByPath('/my-group-0123456789abcdef0123456789abcdef-omd/doc-1', menuData)?.key, 'md-1')
})

if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    location: { pathname: '/doc.html', host: 'localhost', protocol: 'http:' },
    console,
  }
}

function createMockSwagger(i18n = messages['en-US']) {
  setActivePinia(createPinia())
  const storage = new Map()
  const localStore = {
    getItem: async k => storage.get(k) ?? null,
    setItem: async (k, v) => { storage.set(k, v); return v },
    removeItem: async k => { storage.delete(k) },
  }
  const swagger = new SwaggerBootstrapUi({
    localStore,
    i18n: 'en-US',
    i18nInstance: i18n,
    settings: { language: 'en-US', enableSwaggerBootstrapUi: true },
  })
  swagger.analysisGroupSuccess([{ name: 'default', url: '/v2/api-docs', location: '/v2/api-docs', swaggerVersion: '2.0' }])
  swagger.currentInstance = swagger.instances[0]
  return swagger
}

check('Knife4jAsync OAS2 XML request serializes XML string and ignoreParameters filters JSON requestValue', () => {
  const swagger = createMockSwagger()
  const oas2Doc = {
    swagger: '2.0',
    info: { title: 'Demo', version: '1.0' },
    basePath: '/',
    definitions: {
      OrderReq: {
        type: 'object',
        xml: { name: 'OrderXml' },
        properties: {
          keep: { type: 'string', example: 'yes' },
          secret: { type: 'string', example: 'no' },
        },
      },
    },
    paths: {
      '/xml': {
        post: {
          tags: ['Orders'],
          summary: 'Create XML',
          operationId: 'createXml',
          consumes: ['application/xml'],
          parameters: [{ name: 'body', in: 'body', schema: { $ref: '#/definitions/OrderReq' } }],
          responses: { '200': { description: 'OK' } },
        },
      },
      '/json': {
        post: {
          tags: ['Orders'],
          summary: 'Create JSON',
          operationId: 'createJson',
          consumes: ['application/json'],
          'x-ignoreParameters': [{ secret: true }],
          parameters: [{ name: 'body', in: 'body', schema: { $ref: '#/definitions/OrderReq' } }],
          responses: { '200': { description: 'OK' } },
        },
      },
      '/json-empty-body': {
        post: {
          tags: ['Orders'],
          summary: 'Create Empty JSON',
          operationId: 'createEmptyJson',
          consumes: ['application/json'],
          'x-ignoreParameters': [{ secret: true }],
          parameters: [{ name: 'body', in: 'body', schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' } },
        },
      },
    },
  }
  swagger.currentInstance.swaggerData = oas2Doc
  swagger.analysisDefinition(oas2Doc)

  const xmlApi = swagger.currentInstance.paths.find(p => p.operationId === 'createXml')
  swagger.initApiInfoAsync(xmlApi)
  assert.equal(xmlApi.xmlRequest, true)
  assert.equal(typeof xmlApi.requestValue, 'string')
  assert.match(xmlApi.requestValue, /<OrderReq>/)
  assert.match(xmlApi.requestValue, /<keep>yes<\/keep>/)

  const jsonApi = swagger.currentInstance.paths.find(p => p.operationId === 'createJson')
  swagger.initApiInfoAsync(jsonApi)
  const parsedJson = JSON.parse(jsonApi.requestValue)
  assert.equal(parsedJson.keep, 'yes')
  assert.equal('secret' in parsedJson, false, 'x-ignoreParameters should filter secret from requestValue')

  const emptyJsonApi = swagger.currentInstance.paths.find(p => p.operationId === 'createEmptyJson')
  swagger.initApiInfoAsync(emptyJsonApi)
  assert.equal(emptyJsonApi.requestValue, null, 'empty body txtValue must not become string "null"')
})

check('Knife4jAsync sanitizes slash in tags and honors apiInfo.showUrl', () => {
  const swagger = createMockSwagger()
  const oas2Doc = {
    swagger: '2.0',
    info: { title: 'Demo', version: '1.0' },
    basePath: '/',
    paths: {
      '/original': {
        get: {
          tags: ['User/Admin'],
          summary: 'Get user',
          operationId: 'getUser',
          showUrl: '/override/path',
          responses: { '200': { description: 'OK' } },
        },
      },
    },
  }
  swagger.currentInstance.swaggerData = oas2Doc
  swagger.analysisDefinition(oas2Doc)
  const api = swagger.currentInstance.paths[0]
  assert.deepEqual(api.tags, ['User-Admin'])
  assert.ok(swagger.currentInstance.tags.some(t => t.name === 'User-Admin'))
  assert.ok(!swagger.currentInstance.tags.some(t => t.name === 'User/Admin'))
  assert.equal(api.showUrl, '/override/path')
})

check('Knife4jAsync OAS2 model parsing handles required, items.enum, title, format, description and additionalProperties maps', () => {
  const swagger = createMockSwagger(messages['en-US'])
  const oas2Doc = {
    swagger: '2.0',
    info: { title: 'Demo', version: '1.0' },
    basePath: '/',
    definitions: {
      Child: {
        type: 'object',
        description: 'ChildModelDesc',
        properties: {
          name: { type: 'string', example: 'c1' },
        },
      },
      Parent: {
        type: 'object',
        description: 'ParentModelDesc',
        properties: {
          id: {
            type: 'integer',
            format: 'int64',
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          extra: {
            type: 'object',
          },
          status: {
            type: 'string',
            required: true,
            title: 'StatusTitle',
            description: 'Desc',
            enum: ['ON', 'OFF'],
          },
          codes: {
            type: 'array',
            description: 'Codes',
            items: { type: 'string', enum: ['X', 'Y'] },
          },
          ids: {
            type: 'array',
            items: { type: 'integer', format: 'int64' },
          },
          child: {
            $ref: '#/definitions/Child',
          },
          mapOfChildList: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: { $ref: '#/definitions/Child' },
            },
          },
        },
      },
    },
    paths: {},
  }
  swagger.currentInstance.swaggerData = oas2Doc
  swagger.analysisDefinition(oas2Doc)

  const parentDef = swagger.currentInstance.difArrs.find(d => d.name === 'Parent')
  swagger.analysisDefinitionAsyncOAS2(oas2Doc, parentDef, true)
  assert.ok(Array.isArray(parentDef.value.mapOfChildList.additionalProperties1), 'additionalProperties array-of-ref should be wrapped in array')
  assert.equal(parentDef.value.mapOfChildList.additionalProperties1[0].name, 'c1')

  const treeModel = swagger.analysisDefinitionRefTableModel(
    swagger.currentInstance.id,
    swagger.currentInstance.swaggerTreeTableModels.Parent
  )
  assert.equal(treeModel.description, 'ParentModelDesc')
  const byName = Object.fromEntries(treeModel.params.map(p => [p.name, p]))
  assert.equal(byName.id.type, 'integer(int64)', 'top-level integer format must be preserved')
  assert.equal(byName.createdAt.type, 'string(date-time)', 'top-level string format must be preserved')
  assert.equal(byName.extra.type, 'object')
  assert.equal(byName.status.require, true)
  assert.match(byName.status.description, /^StatusTitle:/)
  assert.match(byName.status.description, /Avalible:ON,OFF/)
  assert.match(byName.codes.description, /Avalible:X,Y/)
  assert.equal(byName.ids.schemaValue, 'integer(int64)')
  assert.equal(byName.child.description, 'ChildModelDesc')
})

check('Knife4jAsync openDocuments filters by mdTag.group and falls back from extensions', () => {
  const swagger = createMockSwagger()
  swagger.openV3Documents({
    'x-openapi': {
      'x-markdownFiles': [
        { name: 'ForDefault', group: 'default', children: [{ title: 'A', content: 'hi' }] },
        { name: 'ForOther', group: 'other', children: [{ title: 'B', content: 'no' }] },
        { name: 'Shared', children: [{ title: 'C', content: 'all' }] },
      ],
    },
  })
  const names = swagger.currentInstance.markdownFiles.map(f => f.name)
  assert.deepEqual(names, ['ForDefault', 'Shared'])
})

check('Batch 2 static contracts: oauth2, doc.html, localStore, BasicLayout, Document, Debug, knife4j.less, Knife4jAsync', () => {
  // oauth2.html sends client_id & client_secret in body data, not query params
  assert.match(oauth2HtmlSrc, /data:\s*`client_id=.*&client_secret=/)
  assert.doesNotMatch(oauth2HtmlSrc, /"client_id"\s*:/)
  assert.doesNotMatch(oauth2HtmlSrc, /"client_secret"\s*:/)

  // doc.html uses relative favicon path
  assert.match(docHtmlSrc, /href="\.\/knife4j-next-mark\.svg"/)

  // local.js guards undefined before JSON.parse(JSON.stringify(value))
  assert.match(localStoreSrc, /value\s*!==\s*undefined|typeof\s+value\s*!==\s*['"]undefined['"]|value\s*===\s*undefined/)

  // BasicLayout restores openFirstTabMenu and swagger.value guard
  assert.match(basicLayoutSrc, /function\s+openFirstTabMenu\s*\(/)
  assert.match(basicLayoutSrc, /if\s*\(\s*!swagger\.value\s*\)/)

  // Document.vue restores doc.example i18n, multi-code response header title, response model description and non-ref children
  assert.match(documentSrc, /\$t\(['"]doc\.example['"]\)/)
  assert.doesNotMatch(documentSrc, /,示例值\(\{\{\s*record\.example\s*\}\}\)/)
  const respHeaderTitleMatches = documentSrc.match(/\$t\(['"]doc\.responseHeaderParams['"]\)/g) || []
  assert.equal(respHeaderTitleMatches.length, 2, 'both multi-code and single-code response header tables need title')
  assert.match(documentSrc, /param\.description\s*=\s*model\.description/)
  assert.match(documentSrc, /childrenParamArray\s*=\s*respdata\.filter/)

  // Debug.vue & knife4j.less drag-and-drop upload, Blob+assertProducesJson guard, filename trim, header placeholder, global header require
  assert.match(debugSrc, /handleFileDrop/)
  assert.match(debugSrc, /const isNewRow = record\.new/)
  assert.match(debugSrc, /record\.multipart \? Array\.from\(files\) : \[files\[0\]\]/)
  assert.match(debugSrc, /\$t\(['"]debug\.form\.dragTip['"]\)/)
  assert.match(debugSrc, /knife4j-file-upload-area/)
  assert.match(knife4jLessSrc, /\.knife4j-file-upload-area/)
  assert.match(debugSrc, /res\.data instanceof Blob && KUtils\.assertProducesJson\(res\.data\.type\)/)
  assert.match(debugSrc, /_hdvalue\.toLowerCase\(\)\.trim\(\)/)
  assert.match(debugSrc, /record\.description\s*!=\s*null\s*&&\s*record\.description\s*!=\s*['"]['"]\s*\)\s*\?\s*record\.description/)
  assert.doesNotMatch(debugSrc, /content:\s*param\.value,\s*\n\s*require:\s*false/)

  // Knife4jAsync.js timeout 60000 (analysisGroup + analysisApi), $ paths + mdfolder.num, desktop code helper, allOf/deepDef guards
  const timeout60kMatches = knife4jAsyncSrc.match(/timeout:\s*60000/g) || []
  assert.equal(timeout60kMatches.length, 2, 'analysisGroup and analysisApi must use 60000ms timeout')
  assert.match(knife4jAsyncSrc, /path:\s*'GlobalParameters\$'\s*\+\s*groupName/)
  assert.match(knife4jAsyncSrc, /path:\s*'OfficelineDocument\$'\s*\+\s*groupName/)
  assert.match(knife4jAsyncSrc, /path:\s*groupName\s*\+\s*'\$'\s*\+\s*mdid\s*\+\s*'\$omd'/)
  assert.match(knife4jAsyncSrc, /mdfolder\.num\s*=\s*mdfolder\.children\.length/)
  assert.match(knife4jAsyncSrc, /KUtils\.getDesktopCode\(\)/)
  assert.match(knife4jAsyncSrc, /if\s*\(\s*newName\s*\)/)
  assert.match(knife4jAsyncSrc, /if\s*\(\s*deepDef\s*!=\s*null\s*\)/)
})

if (failures.length > 0) {
  console.error(failures.join('\n'))
  process.exit(1)
}

console.log('vue3 Vue2-alignment P0+P1 check passed')
