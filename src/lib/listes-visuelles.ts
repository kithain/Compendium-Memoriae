function pointAt(container:HTMLElement, offset:number, before:boolean):[Node, number] {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let left = offset;
  let last:Node|null = null;
  while(walker.nextNode()) {
    last = walker.currentNode;
    const length = last.textContent!.length;
    if(before ? left < length : left <= length) return [last, left];
    left -= length;
  }
  return last ? [last, last.textContent!.length] : [container, 0];
}

function copyText(container:HTMLElement, start:number, end:number):DocumentFragment {
  if(end <= start) return document.createDocumentFragment();
  const range = document.createRange();
  range.setStart(...pointAt(container, start, true));
  range.setEnd(...pointAt(container, end, false));
  const copy = range.cloneContents();
  // Une ligne entièrement en gras ou dans un lien garde sa mise en forme.
  const common = range.commonAncestorContainer;
  for(let parent = common instanceof HTMLElement ? common : common.parentElement; parent && parent !== container; parent = parent.parentElement) {
    const wrapper = parent.cloneNode(false);
    wrapper.appendChild(copy);
    copy.append(wrapper);
  }
  return copy;
}

/**
 * Le navigateur ne sait pas découper un paragraphe dont les lignes sont séparées par de simples
 * retours : il les réunit dans une puce et en répète. Chaque ligne sélectionnée devient ici un élément.
 * Renvoie faux si la sélection ne contient aucun paragraphe de ce type.
 */
export function listSelectedLines(root:HTMLElement, range:Range, ordered:boolean):boolean {
  const collapsed = range.collapsed;
  const blocks = Array.from(root.querySelectorAll<HTMLElement>('.structured-content-plain'))
    .filter(block => range.intersectsNode(block) && !block.querySelector('div,p,ul,ol,br,table,pre,blockquote,h1,h2,h3,h4,h5,h6'))
    .flatMap(block => {
      const inside = document.createRange();
      inside.selectNodeContents(block);
      const text = block.textContent ?? '';
      const offset = (node:Node, position:number) => {
        const side = inside.comparePoint(node, position);
        if(side) return side < 0 ? 0 : text.length;
        const before = document.createRange();
        before.selectNodeContents(block);
        before.setEnd(node, position);
        return before.toString().length;
      };
      let start = offset(range.startContainer, range.startOffset);
      let end = offset(range.endContainer, range.endOffset);
      if(!collapsed && !text.slice(start, end).trim()) return [];
      while(!collapsed && text[end - 1] === '\n') end--;
      start = start ? text.lastIndexOf('\n', start - 1) + 1 : 0;
      const newline = text.indexOf('\n', end);
      end = newline === -1 ? text.length : newline;
      return [{block, text, start, end}];
    });
  if(!blocks.some(({text}) => text.includes('\n'))) return false;

  const lists:HTMLElement[] = [];
  for(const {block, text, start, end} of blocks) {
    const list = document.createElement(ordered ? 'ol' : 'ul');
    list.className = 'structured-list';
    let position = start;
    for(const line of text.slice(start, end).split('\n')) {
      if(line.trim() || collapsed) {
        const item = document.createElement('li');
        item.append(line ? copyText(block, position, position + line.length) : document.createElement('br'));
        list.append(item);
      }
      position += line.length + 1;
    }
    const around = ([from, to]:[number, number]) => {
      if(from >= to) return [];
      const part = block.cloneNode(false) as HTMLElement;
      part.append(copyText(block, from, to));
      return [part];
    };
    block.replaceWith(...around([0, start]), list, ...around([end, text.length]));
    lists.push(list);
  }
  const selection = window.getSelection();
  const next = document.createRange();
  next.setStart(lists[0].firstChild!, 0);
  const last = lists.at(-1)!.lastChild!;
  next.setEnd(last, collapsed && last.firstChild?.nodeName === 'BR' ? 0 : last.childNodes.length);
  if(collapsed) next.collapse(false);
  selection?.removeAllRanges();
  selection?.addRange(next);
  return true;
}
