import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import mightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect';

const noComments = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { comment: 'Comments are banned. Name things so the code explains itself. See COMMENTS.md#no-comments.' },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Shebang') continue;
          context.report({ loc: comment.loc, messageId: 'comment' });
        }
      },
    };
  },
};

const noBoolUseState = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { phase: 'A second boolean useState in one component usually encodes a phase. Use one useState of a union type or a reducer. See TS-BANS.md#no-bool-use-state.' },
  },
  create(context) {
    const boolCounts = [];
    const enter = () => boolCounts.push(0);
    const leave = () => boolCounts.pop();
    const isBooleanState = (call) => {
      const initial = call.arguments[0];
      if (initial && initial.type === 'Literal' && typeof initial.value === 'boolean') return true;
      const typeArguments = call.typeArguments ?? call.typeParameters;
      return Boolean(typeArguments && typeArguments.params.some((param) => param.type === 'TSBooleanKeyword'));
    };
    return {
      FunctionDeclaration: enter,
      'FunctionDeclaration:exit': leave,
      FunctionExpression: enter,
      'FunctionExpression:exit': leave,
      ArrowFunctionExpression: enter,
      'ArrowFunctionExpression:exit': leave,
      CallExpression(node) {
        const isUseState = node.callee.type === 'Identifier' && node.callee.name === 'useState';
        if (!isUseState || boolCounts.length === 0 || !isBooleanState(node)) return;
        boolCounts[boolCounts.length - 1] += 1;
        if (boolCounts[boolCounts.length - 1] > 1) context.report({ node, messageId: 'phase' });
      },
    };
  },
};

const banned = (selector, message) => ({ selector, message });

const effectMessage = 'useEffect is banned. Derive in render, handle it in the event handler, read data through a data hook, or use useSyncExternalStore. See TS-BANS.md#no-use-effect.';
const timerMessage = 'setTimeout and setInterval sequence the UI by wall time. Drive the next step from an event or an animation completion callback. See TS-BANS.md#no-timers.';
const barrelMessage = 'Barrel files are banned. Import from the defining module. See TS-BANS.md#no-barrel-files.';

const restricted = [
  banned('CallExpression[callee.name=/^use(Layout|Insertion)?Effect$/]', effectMessage),
  banned("CallExpression[callee.object.name='React'][callee.property.name=/^use(Layout|Insertion)?Effect$/]", effectMessage),
  banned('CallExpression[callee.name=/^(setTimeout|setInterval)$/]', timerMessage),
  banned('CallExpression[callee.object.name=/^(window|globalThis)$/][callee.property.name=/^(setTimeout|setInterval)$/]', timerMessage),
  banned('ExportAllDeclaration', barrelMessage),
];

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**', '**/ios/**', '**/android/**'] },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      'react-hooks': reactHooks,
      'react-you-might-not-need-an-effect': mightNotNeedAnEffect,
      local: { rules: { 'no-comments': noComments, 'no-bool-use-state': noBoolUseState } },
    },
    rules: {
      'react-you-might-not-need-an-effect/no-derived-state': 'error',
      'react-you-might-not-need-an-effect/no-chain-state-updates': 'error',
      'react-you-might-not-need-an-effect/no-event-handler': 'error',
      'react-you-might-not-need-an-effect/no-adjust-state-on-prop-change': 'error',
      'react-you-might-not-need-an-effect/no-reset-all-state-on-prop-change': 'error',
      'react-you-might-not-need-an-effect/no-pass-live-state-to-parent': 'error',
      'react-you-might-not-need-an-effect/no-pass-data-to-parent': 'error',
      'react-you-might-not-need-an-effect/no-external-store-subscription': 'error',
      'react-you-might-not-need-an-effect/no-initialize-state': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'local/no-comments': 'error',
      'local/no-bool-use-state': 'warn',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      'no-console': 'error',
      'no-restricted-syntax': ['error', ...restricted],
    },
  },
  {
    files: ['**/index.{ts,tsx,mts,cts}'],
    rules: {
      'no-restricted-syntax': ['error', ...restricted, banned('ExportNamedDeclaration[source]', barrelMessage)],
    },
  },
];
