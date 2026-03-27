import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export const useAnalyzeQuotation = () => useMutation({
    mutationFn: (file) => {
        const fd = new FormData();
        fd.append('file', file);
        return api
            .post('/ai/analyze-quotation', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
            .then((r) => r.data.data);
    },
});
