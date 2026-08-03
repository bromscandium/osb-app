export const OPERATORS = ['+', '-', '*', '/'] as const;
export type Operator = (typeof OPERATORS)[number];

const PRECEDENCE: Record<Operator, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
};

const isOperator = (token: string): token is Operator =>
  (OPERATORS as readonly string[]).includes(token);

export const tokenize = (input: string): string[] => {
  const tokens: string[] = [];
  let number = '';

  for (const char of input.replace(/\s/g, '').replace(/,/g, '.')) {
    if (/[0-9.]/.test(char)) {
      number += char;
      continue;
    }

    if (isOperator(char)) {
      // A leading or post-operator minus is a sign, not a subtraction.
      if (
        char === '-' &&
        number === '' &&
        (tokens.length === 0 || isOperator(tokens[tokens.length - 1] ?? ''))
      ) {
        number = '-';
        continue;
      }

      if (number !== '' && number !== '-') tokens.push(number);
      number = '';
      tokens.push(char);
      continue;
    }

    return [];
  }

  if (number !== '' && number !== '-') tokens.push(number);
  return tokens;
};

const applyOperator = (
  operator: Operator,
  left: number,
  right: number,
): number | null => {
  switch (operator) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '*':
      return left * right;
    case '/':
      return right === 0 ? null : left / right;
  }
};

/**
 * Deliberately small: numbers and the four operators, with normal precedence
 * and no parentheses. An amount field does not need an expression language,
 * and every construct that is not supported is one that cannot go wrong.
 */
export const evaluate = (input: string): number | null => {
  const tokens = tokenize(input);
  if (tokens.length === 0) return null;

  const values: number[] = [];
  const operators: Operator[] = [];

  const reduce = () => {
    const operator = operators.pop();
    const right = values.pop();
    const left = values.pop();

    if (operator === undefined || right === undefined || left === undefined) {
      return false;
    }

    const result = applyOperator(operator, left, right);
    if (result === null) return false;

    values.push(result);
    return true;
  };

  for (const token of tokens) {
    if (isOperator(token)) {
      while (
        operators.length > 0 &&
        PRECEDENCE[operators[operators.length - 1] as Operator] >=
          PRECEDENCE[token]
      ) {
        if (!reduce()) return null;
      }
      operators.push(token);
      continue;
    }

    const value = Number(token);
    if (!Number.isFinite(value)) return null;
    values.push(value);
  }

  while (operators.length > 0) {
    if (!reduce()) return null;
  }

  const result = values[0];
  return values.length === 1 && result !== undefined && Number.isFinite(result)
    ? result
    : null;
};

export const appendToExpression = (expression: string, key: string): string => {
  if (key === 'clear') return '';
  if (key === 'backspace') return expression.slice(0, -1);

  const last = expression.slice(-1);

  if (isOperator(key)) {
    if (expression === '') return key === '-' ? key : expression;
    if (isOperator(last)) return expression.slice(0, -1) + key;
    return expression + key;
  }

  if (key === '.') {
    const currentNumber = expression.split(/[+\-*/]/).pop() ?? '';
    if (currentNumber.includes('.')) return expression;
    return expression === '' || isOperator(last)
      ? `${expression}0.`
      : `${expression}.`;
  }

  return expression + key;
};

export const isExpression = (input: string): boolean =>
  tokenize(input).some((token) => isOperator(token));
