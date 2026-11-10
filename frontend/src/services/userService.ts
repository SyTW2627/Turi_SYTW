import type { IUserProfile } from '../types/user';

export const fetchUserProfile = async (userId: string): Promise<IUserProfile> => {
  const response = await fetch(`/api/users/${userId}`, {
    method: 'GET',
    credentials: 'include', // Asegura que las cookies se envíen con la solicitud
  });

  if (!response.ok) {
    throw new Error('Error al obtener el perfil');
  }

  return response.json();
};