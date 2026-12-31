import { createElement as h, Fragment, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MdCatalog, MdEditor, MdPreview, config } from '../packages/index';
import '../packages/MdEditor/styles/style.scss';

const mode = location.search.slice(1);
const host = document.querySelector('main');
const root =
  mode === 'detached'
    ? document.createElement('div')
    : mode === 'shadow'
      ? host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'))
      : host;
const preview = ['catalog', 'detached', 'shadow', 'echarts-preview'].includes(mode);
const source =
  mode === 'catalog'
    ? '# First\n\n' + 'paragraph\n\n'.repeat(60) + '# Second\n\n# Last'
    : preview
      ? '![image](/image.svg)'
      : 'original';

const errors = [];
const changes = [];
const editors = {};
const api = (window.fixture = {
  root,
  editors,
  changes,
  errors,
  view: () => editors.a.getEditorView(),
  text: () => api.view().state.doc.toString()
});

// 精确控制格式化返回的时机，无需依赖文章长度或 CPU 速度。
if (mode.startsWith('format')) {
  config({
    editorExtensions: {
      prettier: {
        prettierInstance: {
          format: () =>
            new Promise((resolve, reject) => Object.assign(api, { resolve, reject }))
        },
        parserMarkdownInstance: {}
      }
    }
  });
}

const props = (id) => ({
  id,
  ref: (value) => {
    editors[id] = value;
  },
  maxLength: mode.endsWith('limit') ? 3 : undefined,
  noHighlight: true,
  noMermaid: true,
  noEcharts: !mode.startsWith('echarts'),
  noKatex: true,
  noUploadImg: true,
  noPrettier: mode !== 'format',
  toolbars: mode === 'format' ? ['prettier'] : mode === 'toolbar' ? ['fullscreen'] : [],
  onError: (e) => errors.push(e.name)
});
const catalog = { editorId: 'a', scrollElement: document.documentElement };

function App() {
  const [value, setValue] = useState(source);
  api.change = setValue;
  return h(
    Fragment,
    null,
    h(preview ? MdPreview : MdEditor, {
      ...props('a'),
      value,
      onChange: (next) => {
        changes.push(next);
        setValue(next);
      }
    }),
    mode === 'two' && h(MdEditor, props('b')),
    mode === 'catalog' && h(MdCatalog, catalog)
  );
}
const app = createRoot(root);
api.unmount = () => app.unmount();
app.render(h(App));
