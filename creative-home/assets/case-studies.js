import { j as jsxRuntime } from './client-BW4HFQ8H.js';
import { folderProjects } from './folder-projects.js?v=7';
import { caseStudyPages } from './case-study-pages.js';

const { jsx, jsxs } = jsxRuntime;
const categories = {
  tomato: '用户增长产品设计',
  'night-cat': '产品定义与 UI 设计',
  jd: '交互设计',
  ledongli: 'UX 改版探索',
};

export const galleryProjects = folderProjects.map(({ id, title, color }, index) => ({
  id,
  title,
  subtitle: categories[id],
  image: new URL('cover-' + id + '.png', import.meta.url).href,
  style: {
    '--x': (index - 1.5) * 162 + 'px',
    '--y': '0px',
    '--rot': '0deg',
    '--z': index + 1,
    '--accent': color,
  },
}));

export function CaseStudies() {
  return jsx('div', {
    className: 'case-studies',
    children: galleryProjects.map(project => jsxs('section', {
      id: 'project-' + project.id,
      tabIndex: -1,
      className: 'case-study',
      'aria-labelledby': 'title-' + project.id,
      children: [
        jsxs('header', {
          className: 'case-study-heading',
          children: [
            jsxs('div', {
              children: [
                jsx('p', { children: project.subtitle }),
                jsx('h2', { id: 'title-' + project.id, children: project.title }),
              ],
            }),
            jsx('a', { href: '#intro', children: '返回首页文件夹 ↑' }),
          ],
        }),
        jsx('div', {
          className: 'case-study-pages',
          children: caseStudyPages[project.id].map(([file, width, height, description]) => jsx('img', {
            src: new URL('/_assets/portfolio-projects/' + project.id + '/' + file, import.meta.url).href,
            width,
            height,
            alt: project.title + ' · ' + description,
            loading: 'lazy',
            decoding: 'async',
          }, file)),
        }),
      ],
    }, project.id)),
  });
}
