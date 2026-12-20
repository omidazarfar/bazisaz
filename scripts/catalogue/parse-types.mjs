// Reads the shapes of a game file from TypeScript source, with their /** */ notes, for the block catalogue
// (scripts/catalogue.mjs). Not a TypeScript parser: it knows the few forms src/format/types.ts and the block files
// use — interfaces, `type X = …` aliases and unions, `const X = [...] as const`, and object types written inline.

/** The text with comments, strings and brackets understood: calls `visit(i, char, depth)` for code characters. */
function scan(text, visit) {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (visit(i, '/*', depth, end + 2) === false) return;
      i = end + 1;
      continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      i = (end < 0 ? text.length : end) - 1;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < text.length && text[j] !== c) j += text[j] === '\\' ? 2 : 1;
      if (visit(i, 'str', depth, j + 1) === false) return;
      i = j;
      continue;
    }
    if ('{[(<'.includes(c)) depth++;
    if (visit(i, c, depth) === false) return;
    if ('}])>'.includes(c) && !(c === '>' && text[i - 1] === '=')) depth--;
  }
}

/** Where the bracket opened at `open` closes. */
function closing(text, open) {
  let end = -1;
  const start = text[open];
  scan(text.slice(open), (i, c, depth) => {
    if ('}])>'.includes(c) && depth === 1 && !(c === '>' && text[open + i - 1] === '=')) {
      end = open + i;
      return false;
    }
  });
  if (end < 0) throw new Error(`No closing bracket for ${start} at ${open}`);
  return end;
}

/** A /** *\/ comment's words, without the stars; and its @example parts. */
export function readDoc(raw) {
  const body = raw.replace(/^\/\*\*?/, '').replace(/\*\/$/, '').split('\n').map((l) => l.replace(/^\s*\* ?/, '')).join('\n');
  const examples = [];
  const text = body
    .replace(/@example\b([^\n]*)\n?([\s\S]*?)(?=@example\b|$)/g, (_, title, code) => {
      examples.push({ title: title.trim(), code: code.trim() });
      return '';
    })
    .trim();
  return { text: text.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/([^\n])\n(?!\n|\s*[-|])/g, '$1 ').trim(), examples };
}

/** Splits at top-level separators, keeping each piece's /** *\/ notes apart from its code. */
function pieces(text, separators) {
  const out = [];
  let start = 0;
  let docs = [];
  // A note after a piece's code is the next piece's (in a union, the note of the member after the |).
  let after = [];
  let code = '';
  const finish = (end) => {
    code += text.slice(start, end);
    if (code.trim() || docs.length) out.push({ docs, code: code.trim() });
    docs = after;
    after = [];
    code = '';
  };
  scan(text, (i, c, depth, end) => {
    // A note inside a nested { } belongs to that type's members, not to the next piece here.
    if (c === '/*' && depth === 0) {
      code += text.slice(start, i);
      (code.trim() ? after : docs).push(text.slice(i, end));
      start = end;
      return;
    }
    if (depth === 0 && separators(c, i, code + text.slice(start, i))) {
      finish(i);
      start = i + 1;
    }
  });
  finish(text.length);
  return out;
}

const joinDocs = (docs) => {
  const read = docs.map(readDoc);
  return { text: read.map((d) => d.text).filter(Boolean).join(' '), examples: read.flatMap((d) => d.examples) };
};

/** The members of an object type's body: `name?: type` with their notes. */
export function readMembers(body) {
  // A member ends at a ; or , at the top level, or at a line end where its type does not go on.
  const parts = pieces(body, (c, i, sofar) => {
    if (c === ';' || c === ',') return true;
    if (c !== '\n') return false;
    const so = sofar.trim();
    if (!so || /[|&:=(<,]$/.test(so) || !/^[\w$'"]+\??\s*:/.test(so)) return false;
    const next = body.slice(i + 1).match(/^\s*(\S)/)?.[1];
    return next !== '|' && next !== '&';
  });
  const members = [];
  for (const { docs, code } of parts) {
    const m = code.match(/^(readonly\s+)?['"]?([\w$]+)['"]?(\?)?\s*:\s*([\s\S]+)$/);
    if (!m) continue;
    members.push({ name: m[2], optional: Boolean(m[3]), type: tidy(m[4]), doc: joinDocs(docs) });
  }
  return members;
}

const tidy = (type) => type.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/^\| /, '').trim();

/** The members of a union written out, each with its notes. */
export function readUnion(text) {
  const t = text.trim().replace(/^\|/, '');
  // A member's note comes before the | that starts it: it is the next member's.
  const out = [];
  let waiting = [];
  for (const { docs, code } of pieces(t, (c) => c === '|')) {
    waiting.push(...docs);
    if (!code) continue;
    // raw keeps the notes inside an inline object (`{ type: 'spawn'; /** … */ apart?: number }`) for its fields.
    out.push({ doc: joinDocs(waiting), type: tidy(code), raw: code.trim() });
    waiting = [];
  }
  return out;
}

/** An object type written inline (`{ type: 'x'; a: T }`): its members; null for anything else. */
export function inlineObject(type) {
  const t = type.trim();
  if (!t.startsWith('{') || closing(t, 0) !== t.length - 1) return null;
  return readMembers(t.slice(1, -1));
}

/** The string values a type allows, when it is only string literals (or a const list's type); null otherwise. */
export function literals(type, source) {
  const t = type.trim().replace(/^\((.*)\)$/, '$1');
  const parts = t.split('|').map((p) => p.trim());
  if (parts.length && parts.every((p) => /^'[^']*'$/.test(p))) return parts.map((p) => p.slice(1, -1));
  const alias = source?.aliases.get(t);
  if (alias) return literals(alias.type, source);
  const list = t.match(/^\(typeof (\w+)\)\[number\]$/);
  if (list && source?.consts.has(list[1])) return source.consts.get(list[1]);
  return null;
}

/**
 * Everything one source file declares: interfaces (by name, with their notes and members), type aliases (their
 * text, notes, and members when a union), `as const` lists of strings, and the blocks it adds to MoreActions,
 * MoreTriggers or MoreBehaviors.
 */
export function readSource(source, into = { interfaces: new Map(), aliases: new Map(), consts: new Map(), more: { MoreActions: new Map(), MoreTriggers: new Map(), MoreBehaviors: new Map() } }) {
  const text = source.replace(/\r\n?/g, '\n');
  const noteBefore = (at) => {
    // Several notes in a row before one declaration are all its.
    const docs = [];
    let before = text.slice(0, at);
    for (;;) {
      before = before.replace(/\s*(export\s+)?$/, '');
      if (!before.endsWith('*/')) break;
      const open = before.lastIndexOf('/**');
      if (open < 0) break;
      docs.unshift(before.slice(open));
      before = before.slice(0, open);
    }
    return joinDocs(docs);
  };
  for (const m of text.matchAll(/(?:^|\n)[ \t]*(?:export\s+)?interface\s+(\w+)(?:<[^>]*>)?(?:\s+extends\s+[^{]+)?\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    const body = text.slice(open + 1, closing(text, open));
    const name = m[1];
    if (name in into.more) {
      for (const member of readMembers(body)) into.more[name].set(member.name, { doc: member.doc, type: member.type });
      continue;
    }
    if (!into.interfaces.has(name)) into.interfaces.set(name, { doc: noteBefore(m.index + (m[0].startsWith('\n') ? 1 : 0)), members: readMembers(body) });
  }
  for (const m of text.matchAll(/(?:^|\n)(?:export\s+)?type\s+(\w+)(?:<[^>]*>)?\s*=/g)) {
    const start = m.index + m[0].length;
    let end = text.length;
    scan(text.slice(start), (i, c, depth) => {
      if (c === ';' && depth === 0) {
        end = start + i;
        return false;
      }
    });
    const type = text.slice(start, end);
    into.aliases.set(m[1], { doc: noteBefore(m.index + (m[0].startsWith('\n') ? 1 : 0)), type: tidy(type), union: readUnion(type) });
  }
  for (const m of text.matchAll(/(?:^|\n)export\s+const\s+(\w+)\s*=\s*\[([^\]]*)\]\s*as\s+const/g)) {
    into.consts.set(m[1], [...m[2].matchAll(/'([^']*)'/g)].map((x) => x[1]));
  }
  return into;
}
