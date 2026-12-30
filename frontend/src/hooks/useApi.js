import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';

export function message(error) {
  return error.response?.data?.message || 'CampWise could not connect. Please try again.';
}

export default function useApi(url) {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion(n => n + 1), []);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    api.get(url, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ url, data: data.data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ url, error: message(error) });
    });
    return () => controller.abort();
  }, [url, version]);
  return { ...(result.url === url ? result : {}), reload };
}
