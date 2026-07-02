import { createContext, useContext } from 'react';

export const AuthContext = createContext({ email: '', isAdmin: false });

export function useAuth() {
  return useContext(AuthContext);
}
