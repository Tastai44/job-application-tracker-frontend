import { describe, expect, it } from 'vitest';

import { toQueryString } from './queryString';

describe('toQueryString', () => {
  it('repeats array values as separate keys, as ASP.NET Core binds them', () => {
    expect(toQueryString({ status: ['Applied', 'Interviewing'] })).toBe('status=Applied&status=Interviewing');
  });

  it('serializes numbers and booleans', () => {
    expect(toQueryString({ page: 2, pageSize: 50, openOnly: true, descending: false })).toBe(
      'page=2&pageSize=50&openOnly=true&descending=false',
    );
  });

  it('omits undefined, null, empty and whitespace-only values so backend defaults apply', () => {
    expect(
      toQueryString({ search: '', companyId: undefined, workMode: null, industry: '   ', page: 1 }),
    ).toBe('page=1');
  });

  it('omits empty arrays and blank array items', () => {
    expect(toQueryString({ status: [], type: ['', 'Video'] })).toBe('type=Video');
  });

  it('encodes reserved characters', () => {
    expect(toQueryString({ search: 'C# & .NET' })).toBe('search=C%23+%26+.NET');
  });
});
