export const OPERATORS = ['+', '-', '*', '/'] as const;
export type Operator = (typeof OPERATORS)[number];

const PRECEDENCE: Record<Operator, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
};

const isOperator = (token: string | undefined): token is Operator =>
  (OPERATORS as readonly (string | undefined)[]).includes(token);

interface TokenState {
  tokens: string[];
  number: string;
  depth: number;
  negated: Set<number>;
}

const flushNumber = (state: TokenState) => {
  if (state.number !== '') {
    state.tokens.push(state.number);
  }
  state.number = '';
};

const startsNegative = (state: TokenState, char: string): boolean => {
  const before = state.tokens[state.tokens.length - 1];
  return (
    char === '-' &&
    state.number === '' &&
    (before === undefined || isOperator(before) || before === '(')
  );
};

const onOperator = (state: TokenState, char: string) => {
  if (startsNegative(state, char)) {
    state.number = '-';
    return;
  }
  flushNumber(state);
  state.tokens.push(char);
};

const onOpen = (state: TokenState) => {
  if (state.number === '-') {
    state.tokens.push('(', '-1', '*');
    state.negated.add(state.depth);
    state.number = '';
  } else flushNumber(state);
  state.depth += 1;
  state.tokens.push('(');
};

const onClose = (state: TokenState) => {
  flushNumber(state);
  state.depth -= 1;
  state.tokens.push(')');
  if (state.negated.delete(state.depth)) {
    state.tokens.push(')');
  }
};

const readChar = (state: TokenState, char: string): boolean => {
  if (/[0-9.]/.test(char)) {
    state.number += char;
    return true;
  }
  if (isOperator(char)) {
    onOperator(state, char);
    return true;
  }
  if (char === '(') {
    onOpen(state);
    return true;
  }
  if (char === ')') {
    onClose(state);
    return true;
  }
  return false;
};

export const tokenize = (input: string): string[] => {
  const state: TokenState = {
    tokens: [],
    number: '',
    depth: 0,
    negated: new Set(),
  };

  for (const char of input.replace(/\s/g, '').replace(/,/g, '.')) {
    if (!readChar(state, char)) return [];
  }

  flushNumber(state);
  return state.tokens;
};

const OPERATIONS: Record<Operator, (left: number, right: number) => number> = {
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => (right === 0 ? NaN : left / right),
};

const applyOperator = (
  operator: Operator | '(' | undefined,
  left: number,
  right: number,
): number => (isOperator(operator) ? OPERATIONS[operator](left, right) : NaN);

interface Stacks {
  values: number[];
  operators: (Operator | '(')[];
}

const reduce = ({ values, operators }: Stacks) => {
  const right = values.pop() ?? NaN;
  const left = values.pop() ?? NaN;
  values.push(applyOperator(operators.pop(), left, right));
};

const closeBracket = (stacks: Stacks): boolean => {
  const { operators } = stacks;
  while (operators.length > 0 && operators[operators.length - 1] !== '(') {
    reduce(stacks);
  }
  return operators.pop() === '(';
};

const pushOperator = (stacks: Stacks, token: Operator) => {
  const { operators } = stacks;
  while (operators.length > 0 && operators[operators.length - 1] !== '(') {
    const above = operators[operators.length - 1] as Operator;
    if (PRECEDENCE[above] < PRECEDENCE[token]) break;
    reduce(stacks);
  }
  operators.push(token);
};

const pushValue = (stacks: Stacks, token: string) => {
  const value = Number(token);
  stacks.values.push(Number.isFinite(value) ? value : NaN);
};

const readToken = (stacks: Stacks, token: string): boolean => {
  if (token === '(') {
    stacks.operators.push(token);
    return true;
  }
  if (token === ')') return closeBracket(stacks);
  if (isOperator(token)) pushOperator(stacks, token);
  else pushValue(stacks, token);
  return true;
};

export const evaluate = (input: string): number | null => {
  const stacks: Stacks = { values: [], operators: [] };

  for (const token of tokenize(input)) {
    if (!readToken(stacks, token)) return null;
  }

  while (stacks.operators.length > 0) {
    reduce(stacks);
  }

  const { values } = stacks;
  const result = values.pop() ?? NaN;
  return values.length === 0 && Number.isFinite(result) ? result : null;
};

export const nextBracket = (expression: string): '(' | ')' => {
  const opened = expression.split('(').length - expression.split(')').length;
  const last = expression.slice(-1);

  return opened > 0 && /[0-9.)]/.test(last) ? ')' : '(';
};

const appendPercent = (expression: string): string => {
  const tail = /(\d+\.?\d*)$/.exec(expression);
  if (!tail?.[1]) return expression;

  const hundredth = Number(tail[1]) / 100;

  return expression.slice(0, -tail[1].length) + String(hundredth);
};

const appendOperator = (expression: string, key: Operator): string => {
  if (expression === '') return key === '-' ? key : expression;
  if (isOperator(expression.slice(-1))) return expression.slice(0, -1) + key;
  return expression + key;
};

const appendDecimal = (expression: string): string => {
  if (/\.[^+\-*/]*$/.test(expression)) return expression;
  return expression === '' || isOperator(expression.slice(-1))
    ? `${expression}0.`
    : `${expression}.`;
};

const appendDigit = (expression: string, key: string): string =>
  /[0-9]/.test(key) && /(?:^|[+\-*/(])0$/.test(expression)
    ? expression.slice(0, -1) + key
    : expression + key;

const SPECIAL_KEYS: Record<string, (expression: string) => string> = {
  clear: () => '',
  backspace: (expression) => expression.slice(0, -1),
  '%': appendPercent,
  bracket: (expression) => expression + nextBracket(expression),
  '.': appendDecimal,
};

export const appendToExpression = (expression: string, key: string): string => {
  const special = Object.hasOwn(SPECIAL_KEYS, key)
    ? SPECIAL_KEYS[key]
    : undefined;
  if (special) return special(expression);
  if (isOperator(key)) return appendOperator(expression, key);
  return appendDigit(expression, key);
};

export const isExpression = (input: string): boolean =>
  tokenize(input).some((token) => isOperator(token));
