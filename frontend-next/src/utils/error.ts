interface ApiError {
  response?: {
    data?: {
      detail?: string | Array<{ msg?: string; [key: string]: any }> | { message?: string; [key: string]: any };
    };
  };
  message?: string;
}

export const getErrorMessage = (error: ApiError | string | unknown): string => {
  if (typeof error === 'string') return error;
  
  const err = error as ApiError;
  
  if (err?.response?.data?.detail) {
    const detail = err.response.data.detail;
    
    if (typeof detail === 'string') return detail;
    
    if (Array.isArray(detail)) {
      // Handle Pydantic validation errors which are arrays of objects
      return detail.map((d: any) => {
        if (typeof d === 'string') return d;
        if (d?.msg) return d.msg;
        return JSON.stringify(d);
      }).join(', ');
    }
    
    if (typeof detail === 'object' && detail !== null) {
      return detail.message || JSON.stringify(detail);
    }
  }
  
  return (err as any)?.message || 'An unexpected error occurred';
};
