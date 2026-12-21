// Regra local (eslint.config.js a registra como local/no-pt-pt): texto em português é pt-BR, nunca pt-PT. Vale para
// strings, templates, texto de JSX e comentários. A lista de marcas fica em pt-pt-words.cjs.
const { findPtPt } = require('./pt-pt-words.cjs');

module.exports = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Proíbe português europeu (pt-PT) em textos e comentários: use pt-BR.' },
    schema: [],
    messages: { ptPt: '"{{match}}" é pt-PT; em pt-BR: {{suggestion}}.' },
  },
  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode();
    const check = (node, text, loc = node.loc) => {
      const found = findPtPt(text);
      if (found) context.report({ node, loc, messageId: 'ptPt', data: found });
    };
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw);
      },
      JSXText(node) {
        check(node, node.value);
      },
      Program(node) {
        for (const comment of sourceCode.getAllComments()) check(node, comment.value, comment.loc);
      },
    };
  },
};
