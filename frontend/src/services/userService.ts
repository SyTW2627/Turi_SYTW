import type { IUserProfile } from '../types/user';

export const fetchUserProfile = async (userId: string): Promise<IUserProfile> => {
  const response = await fetch(`http://localhost:3000/api/users/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      // Añadí las cabeceras para simular la autenticación y el rol del usuario. Esto es solo para pruebas.
      'X-Test-Id': userId,
      'X-Test-Role': 'turista' 
    }
  });

  if (!response.ok) {
    throw new Error('Error al obtener el perfil');
  }

  return response.json();
};