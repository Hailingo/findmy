import { describe, expect, it } from 'vitest';
import { describeTarget } from './describe-target';

describe('describeTarget', () => {
  it('shows host, port and database', () => {
    expect(
      describeTarget('postgres://user:pass@db.example.com:50014/appdb'),
    ).toBe('db.example.com:50014/appdb');
  });

  it('never includes the user name or password', () => {
    const shown = describeTarget(
      'postgres://secret-user:secret-password@db.example.com/appdb',
    );

    expect(shown).not.toContain('secret-user');
    expect(shown).not.toContain('secret-password');
  });

  it('copes with a URL without a port', () => {
    expect(describeTarget('postgresql://u:p@localhost/findmy')).toBe(
      'localhost/findmy',
    );
  });

  it('does not echo back something that is not a URL', () => {
    expect(describeTarget('not a url with secret')).toBe(
      '(DATABASE_URL is not a valid URL)',
    );
  });
});
