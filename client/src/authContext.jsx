import { createContext, useContext } from 'react';

export const AuthContext = createContext({ email: '', isAdmin: false, tabs: [] });

export function useAuth() {
  return useContext(AuthContext);
}
