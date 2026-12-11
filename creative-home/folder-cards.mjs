import { folderCards as originalCards, folderProjects as originalProjects } from "/creative-home/assets/folder-projects.js";
import { projects } from "/_assets/portfolio-projects/projects-data.mjs";

const publishedIds = new Set(projects.map(({ id }) => id));
export const folderProjects = originalProjects.filter(({ id }) => publishedIds.has(id));
const publishedCards = originalCards.filter(({ id }) => publishedIds.has(id));

export const folderCards = publishedCards.map((card, index) => {
  const offset = index - (publishedCards.length - 1) / 2;
  return {
    ...card,
    style: {
      ...card.style,
      "--peek-x": `${offset * 44}px`,
      "--peek-y": `${-72 + Math.abs(offset) * 7}px`,
      "--card-w": "var(--folder-card-width)",
      "--card-h": "calc(var(--folder-card-width) * 112 / 164)",
      "--open-x": `calc(${offset} * (var(--folder-card-width) + 10px))`,
      "--open-y": `${6 + Math.abs(offset) * 18}px`,
    },
  };
});
