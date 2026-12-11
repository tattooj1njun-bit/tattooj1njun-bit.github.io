export const folderProjects = [
  { id: 'tomato', title: '字节跳动番茄', color: '#fff8bc' },
  { id: 'night-cat', title: '夜猫', color: '#e1d5ff' },
  { id: 'jd', title: '京东电商', color: '#eaf0fd' },
  { id: 'ledongli', title: '乐动力', color: '#25272c' },
];

export const folderCards = folderProjects.map(({ id, title, color }, index) => {
  const offset = index - (folderProjects.length - 1) / 2;
  return {
    id,
    title,
    label: title,
    variant: 'project-cover',
    image: new URL('cover-' + id + '.png', import.meta.url).href,
    style: {
      '--card-w': '164px',
      '--card-h': '112px',
      '--card-color': color,
      '--card-delay': index * 34 + 'ms',
      '--card-z': index + 1,
      '--peek-x': offset * 44 + 'px',
      '--peek-y': -72 + Math.abs(offset) * 7 + 'px',
      '--peek-r': '0deg',
      '--open-x': offset * 143 + 'px',
      '--open-y': 6 + Math.abs(offset) * 18 + 'px',
      '--open-r': '0deg',
      '--open-scale': '1',
    },
  };
});
