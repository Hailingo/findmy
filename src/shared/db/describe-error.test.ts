import { describe, expect, it } from 'vitest';
import { connectionHint, describeError } from './describe-error';

describe('describeError', () => {
  it('uses the message of a normal error', () => {
    expect(describeError(new Error('too many connections'))).toBe(
      'too many connections',
    );
  });

  it('lists the reasons inside an AggregateError with an empty message', () => {
    // What connecting to `localhost` throws when both IPv6 and IPv4 fail.
    const error = new AggregateError([
      new Error('connect ECONNREFUSED ::1:5432'),
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    ]);
    expect(error.message).toBe('');

    expect(describeError(error)).toBe(
      'connect ECONNREFUSED ::1:5432; connect ECONNREFUSED 127.0.0.1:5432',
    );
  });

  it('does not repeat identical reasons', () => {
    const error = new AggregateError([
      new Error('refused'),
      new Error('refused'),
    ]);

    expect(describeError(error)).toBe('refused');
  });

  it('falls back to the error code, then its name, when the message is empty', () => {
    const withCode = Object.assign(new Error(''), { code: 'ECONNRESET' });

    expect(describeError(withCode)).toBe('ECONNRESET');
    expect(describeError(new TypeError(''))).toBe('TypeError');
  });

  it('handles values that are not errors', () => {
    expect(describeError('boom')).toBe('boom');
    expect(describeError(undefined)).toBe('undefined');
  });
});

describe('connectionHint', () => {
  it('suggests starting the database when the connection is refused', () => {
    expect(connectionHint('connect ECONNREFUSED 127.0.0.1:5432')).toContain(
      'docker compose up -d',
    );
  });

  it('has no hint for other failures', () => {
    expect(connectionHint('too many connections')).toBeUndefined();
  });
});
