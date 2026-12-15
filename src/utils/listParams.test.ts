import { describe, expect, it } from 'vitest';

import {
  arrayOfParam,
  boolParam,
  dateParam,
  idParam,
  intParam,
  oneOfParam,
  optionalOneOfParam,
  pageSizeParam,
  parseParams,
  serializeParams,
  stringParam,
} from './listParams';

const spec = {
  page: intParam(1),
  pageSize: pageSizeParam(),
  sort: oneOfParam(['Name', 'Recent'] as const, 'Name'),
  descending: boolParam(false),
  search: stringParam('', 10),
  status: arrayOfParam(['Applied', 'Offer'] as const),
  workMode: optionalOneOfParam(['Remote', 'Hybrid'] as const),
  from: dateParam(),
  companyId: idParam(),
};

const parse = (query: string) => parseParams(spec, new URLSearchParams(query));

describe('list params', () => {
  it('gives every default for an empty query', () => {
    expect(parse('')).toEqual({
      page: 1,
      pageSize: 20,
      sort: 'Name',
      descending: false,
      search: '',
      status: [],
      workMode: undefined,
      from: undefined,
      companyId: undefined,
    });
  });

  it('parses valid values, including repeated keys', () => {
    expect(
      parse(
        'page=3&pageSize=50&sort=Recent&descending=true&search=acme&status=Offer&status=Applied&workMode=Remote&from=2026-03-01&companyId=0f8fad5b-d9cb-469f-a165-70867728950e',
      ),
    ).toEqual({
      page: 3,
      pageSize: 50,
      sort: 'Recent',
      descending: true,
      search: 'acme',
      // In the allowed order, regardless of URL order.
      status: ['Applied', 'Offer'],
      workMode: 'Remote',
      from: '2026-03-01',
      companyId: '0f8fad5b-d9cb-469f-a165-70867728950e',
    });
  });

  it('falls back to defaults for hand-edited or stale values', () => {
    expect(
      parse(
        'page=0&pageSize=7&sort=Salary&descending=maybe&status=Nope&workMode=Mars&from=2026-13-45&companyId=42',
      ),
    ).toEqual(parse(''));
    expect(parse('page=2.5').page).toBe(1);
    expect(parse('page=-1').page).toBe(1);
  });

  it('caps the length of free text', () => {
    expect(parse('search=abcdefghijklmnop').search).toBe('abcdefghij');
  });

  it('leaves defaults out of the URL and keeps unrelated parameters', () => {
    const values = { ...parse(''), page: 2, status: ['Applied' as const, 'Offer' as const] };

    const query = serializeParams(spec, values, new URLSearchParams('tab=notes&page=9'));

    expect(query.toString()).toBe('tab=notes&page=2&status=Applied&status=Offer');
  });

  it('round-trips', () => {
    const query = 'page=4&sort=Recent&descending=true&search=x&status=Offer&from=2026-01-31';
    expect(serializeParams(spec, parse(query)).toString()).toBe(query);
  });
});
