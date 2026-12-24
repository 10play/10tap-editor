import { Schema } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import { EditorView } from '@tiptap/pm/view';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Paste handling of the ProseMirror versions pinned under `resolutions` in
 * package.json, which the published editor bundles inline.
 */

const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: {
      group: 'block',
      content: 'text*',
      parseDOM: [{ tag: 'p' }],
      toDOM: () => ['p', 0],
    },
    box: {
      group: 'block',
      content: 'block+',
      attrs: { kind: { default: 'plain', validate: 'string' } },
      toDOM: (node) => ['section', { 'data-kind': node.attrs.kind }, 0],
    },
    text: {},
  },
});

let view: EditorView | undefined;

/** The slice ProseMirror parses from pasted HTML, before it is inserted. */
const parsePasted = (html: string) => {
  let content: unknown;
  view = new EditorView(document.createElement('div'), {
    state: EditorState.create({ schema }),
    handlePaste: (_view, _event, slice) => {
      content = slice.content.toJSON();
      return true;
    },
  });
  view.pasteHTML(html, new Event('paste') as ClipboardEvent);
  return content;
};

const sliceIn = (kind: unknown) => {
  const context = JSON.stringify(['box', { kind }]).replace(/"/g, '&quot;');
  return `<p data-pm-slice="0 0 ${context}">pasted</p>`;
};

const paragraph = (text: string) => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

afterEach(() => {
  view?.destroy();
  view = undefined;
});

describe('paste', () => {
  // GHSA-c8x8-7fp4-3x9w: an array in place of a string attribute reaches
  // toDOM, where it is rendered as a DOM output spec.
  it('drops slice context whose attributes do not validate', () => {
    expect(parsePasted(sliceIn(['script', 'alert(1)']))).toEqual([
      paragraph('pasted'),
    ]);
  });

  it('keeps slice context whose attributes validate', () => {
    expect(parsePasted(sliceIn('note'))).toEqual([
      { type: 'box', attrs: { kind: 'note' }, content: [paragraph('pasted')] },
    ]);
  });

  // prosemirror-view 1.42 parses pasted HTML from a <body>, which
  // prosemirror-model only treats as a block since 1.25.11.
  it('ignores whitespace around pasted blocks', () => {
    expect(parsePasted('\n<p>one</p>\n<p>two</p>\n')).toEqual([
      paragraph('one'),
      paragraph('two'),
    ]);
  });
});
