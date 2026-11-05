import type { IUserProfile } from '../types/user';

const API_URL = 'http://localhost:3000/api/users';

export const fetchUserProfile = async (userId: string): Promise<IUserProfile> => {
  const response = await fetch(`${API_URL}/${userId}`);
  
  if (!response.ok) {
    throw new Error('Error al obtener el perfil del usuario');
  }
  
  return response.json();
};