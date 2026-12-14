/* Maly silnik szablonow: te same pliki ekranow co w podgladzie (x-dc).
 * Obsluguje {{sciezka}} w tekscie i atrybutach, <sc-if>, <sc-for>, zdarzenia onXxx.
 * Rysuje drzewo wirtualne i laczy je z prawdziwym DOM (zmienia tylko to, co sie zmienilo). */
(function () {
  const EV = { onclick: 'click', ondragstart: 'dragstart', ondragover: 'dragover', ondrop: 'drop', onsubmit: 'submit', onchange: 'input', oninput: 'input', onkeydown: 'keydown' };
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    const parts = path.split('.');
    let v;
    for (let s = scope; s; s = s.__parent) if (Object.prototype.hasOwnProperty.call(s, parts[0])) { v = s[parts[0]]; break; }
    for (let i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }
  function interp(str, scope) {
    const m = /^\{\{\s*([^}]+?)\s*\}\}$/.exec(str);
    if (m) return lookup(m[1], scope);
    return str.replace(HOLE, (_, p) => { const v = lookup(p, scope); return v == null ? '' : String(v); });
  }
  function child(scope, name, val) { const o = { __parent: scope }; o[name] = val; return o; }

  /* szablon -> lista wezlow wirtualnych */
  function build(nodes, scope, out) {
    for (const n of nodes) {
      if (n.nodeType === 3) { const t = n.nodeValue; out.push({ text: t.indexOf('{{') >= 0 ? interp(t, scope) : t }); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.localName;
      if (tag === 'sc-if') { if (interp(n.getAttribute('value'), scope)) build(n.childNodes, scope, out); continue; }
      if (tag === 'sc-for') {
        const list = interp(n.getAttribute('list'), scope) || [], as = n.getAttribute('as');
        for (const it of list) build(n.childNodes, child(scope, as, it), out);
        continue;
      }
      const v = { tag, ns: n.namespaceURI, attrs: {}, on: {}, kids: [] };
      for (const a of n.attributes) {
        const name = a.name, low = name.toLowerCase();
        if (low.startsWith('hint-')) continue;
        if (EV[low]) { const f = interp(a.value, scope); if (typeof f === 'function') v.on[EV[low]] = f; continue; }
        v.attrs[name] = a.value.indexOf('{{') >= 0 ? interp(a.value, scope) : a.value;
      }
      if (n.localName === 'template') { out.push(v); continue; }
      build(n.childNodes, scope, v.kids);
      out.push(v);
    }
    return out;
  }

  function create(v) {
    if (v.text !== undefined) return document.createTextNode(v.text);
    const el = v.ns && v.ns !== 'http://www.w3.org/1999/xhtml' ? document.createElementNS(v.ns, v.tag) : document.createElement(v.tag);
    el.__h = {};
    update(el, v);
    for (const k of v.kids) el.appendChild(create(k));
    return el;
  }
  function same(el, v) {
    if (v.text !== undefined) return el.nodeType === 3;
    return el.nodeType === 1 && el.localName === v.tag;
  }
  function update(el, v) {
    const old = el.__a || {};
    for (const k in v.attrs) {
      let val = v.attrs[k];
      if (val === false || val == null) { if (k in old) el.removeAttribute(k); continue; }
      val = String(val);
      if (old[k] !== val) {
        el.setAttribute(k, val);
        if (k === 'value' && 'value' in el && el.value !== val) el.value = val;
      }
    }
    for (const k in old) if (!(k in v.attrs)) el.removeAttribute(k);
    el.__a = Object.assign({}, v.attrs);
    if (!el.__h) el.__h = {};
    for (const t in v.on) {
      if (!el.__h[t]) el.addEventListener(t, e => { const f = el.__h[t]; if (f) f(e); });
      el.__h[t] = v.on[t];
    }
    for (const t in el.__h) if (!v.on[t]) el.__h[t] = null;
  }
  function patch(parent, vlist) {
    let i = 0;
    for (; i < vlist.length; i++) {
      const v = vlist[i], el = parent.childNodes[i];
      if (!el) { parent.appendChild(create(v)); continue; }
      if (!same(el, v)) { parent.replaceChild(create(v), el); continue; }
      if (v.text !== undefined) { if (el.nodeValue !== v.text) el.nodeValue = v.text; continue; }
      update(el, v);
      patch(el, v.kids);
    }
    while (parent.childNodes.length > vlist.length) parent.removeChild(parent.lastChild);
  }

  /* baza logiki ekranu (jak w podgladzie) */
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; this.__q = false; }
    setState(p) {
      const part = typeof p === 'function' ? p(this.state) : p;
      this.state = Object.assign({}, this.state, part);
      if (!this.__q) { this.__q = true; requestAnimationFrame(() => { this.__q = false; this.__render(); }); }
    }
    componentDidMount() {}
  }
  window.DCLogic = DCLogic;

  window.mountDC = function (tplEl, root, Comp, props) {
    const tpl = tplEl.content;
    const c = new Comp(props);
    c.__render = () => { patch(root, build(tpl.childNodes, c.renderVals(), [])); };
    c.__render();
    c.componentDidMount();
    return c;
  };
})();
