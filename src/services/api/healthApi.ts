import { baseApi } from './baseApi';

/**
 * Backend readiness: `GET /health/ready` answers 200 "Healthy" when the API and its database are reachable,
 * 503 otherwise. Used to tell "the backend is down" apart from ordinary request failures.
 */
export const healthApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getApiHealth: build.query<string, undefined>({
      query: () => ({ url: '/health/ready', responseHandler: 'text' }),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetApiHealthQuery } = healthApi;
