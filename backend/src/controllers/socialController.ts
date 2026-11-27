import type { Response } from 'express';
import Publication from '../models/Publication.js';
import Comment from '../models/Comment.js';
import Mission from '../models/Mission.js';
import { grantRewardsToUser } from '../services/xpEngine.js';
import type { AuthRequest } from '../middlewares/authMiddleware.js';
import User from '../models/User.js';

export const getFeed = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 5;
    const skip = (page - 1) * limit; // Calcular el número de documentos a saltar para la paginación

    // Obtener publicaciones ordenadas por fecha de creación (más recientes primero)
    const publications = await Publication.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'username level avatarUrl') // Solo traer username, level y avatarUrl del autor
      .populate('missionId', 'title description municipality xpReward') // Solo traer title y description de la misión
      .lean(); // Convertir a objetos JavaScript

    const totalPublications = await Publication.countDocuments();
    const hasMore = skip + publications.length < totalPublications;

    const infoPublications = await Promise.all(
      publications.map(async (publication: any) => {
        const commentsCount = await Comment.countDocuments({ publicationId: publication._id });
        const likes = Array.isArray(publication.likes) ? publication.likes : [];
        const isLikedByUser = userId ? likes.some((id: any) => id.toString() === userId) : false;

        return {
          ...publication,
          likesCount: likes.length,
          commentsCount,
          isLikedByUser
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: infoPublications,
      pagination: {
        page,
        hasMore,
        totalPublications
      }
    });
  } catch (error) {
    console.error('Error al obtener el feed:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};

export const LikeSystem = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    const { id: publicationId } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const publication = await Publication.findById(publicationId);
    if (!publication) {
      return res.status(404).json({ success: false, message: 'Publicación no encontrada' });
    }

    const likes = Array.isArray(publication.likes) ? publication.likes : [];
    const isLikedByUser = likes.some((id: any) => id.toString() === userId);

    let updatedPublication;
    if (isLikedByUser) {
      // Si ya le dio like, lo eliminamos
      updatedPublication = await Publication.findByIdAndUpdate(
        publicationId,
        { $pull: { likes: userId } },
        { new: true }
      );
    } else {
      // Si no le dio like, lo agregamos
      updatedPublication = await Publication.findByIdAndUpdate(
        publicationId,
        { $addToSet: { likes: userId } },
        { new: true }
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        likesCount: updatedPublication?.likes.length || 0,
        isLikedByUser: !isLikedByUser // Retornamos el estado actualizado
      }
    });
  } catch (error) {
    console.error('Error al dar like a la publicación:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};

export const getComments = async (req: AuthRequest, res: Response): Promise<Response | void> => {
    try {
        const { id: publicationId } = req.params;
        if (!publicationId || typeof publicationId !== 'string') {
            return res.status(400).json({ success: false, message: 'ID de publicación inválido' });
        }
        const comments = await Comment.find({ publicationId })
            .populate('userId', 'username level avatarUrl')
            .sort({ postedAt: 1 });  // Ordenar por fecha de publicación
        return res.status(200).json({ success: true, data: comments });
    } catch (error) {
        console.error('Error al obtener los comentarios:', error);
        return res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
};

export const addComment = async (req: AuthRequest, res: Response): Promise<Response | void> => {
    try {
        const userId = req.user?.id;
        const { id: publicationId } = req.params;
        const { text } = req.body;

        if (!userId || typeof publicationId !== 'string' ) {
            return res.status(401).json({ success: false, message: 'No autenticado' });
        }
        if (!text || !text.trim()) {
            return res.status(400).json({ success: false, message: 'El contenido del comentario no puede estar vacío' });
        }
        const newComment = await Comment.create({
            userId,
            publicationId,
            text: text.trim(),
            postedAt: new Date()
        });
        const populatedComment = await newComment.populate('userId', 'username level avatarUrl');

        return res.status(201).json({ success: true, message: 'Comentario agregado correctamente', data: populatedComment });
    } catch (error) {
        console.error('Error al agregar el comentario:', error);
        return res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
};

export const createPublication = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    const { missionId, descriptionPub, lat, lng } = req.body;

    if (!missionId || typeof missionId !== 'string') {
      return res.status(400).json({ success: false, message: 'ID de misión no válido' });
    }



    if (!descriptionPub || typeof descriptionPub !== 'string' || !descriptionPub.trim()) {
      return res.status(400).json({ success: false, message: 'La descripción es requerida' });
    }

    const imageUrl = req.file?.path || req.body.imageUrl || ''; // Usar la URL de imagen o proporcionada la solicitud

    // Verificar si la misión existe

    const mission = await Mission.findById(missionId);
    if (!mission) {
      return res.status(404).json({ success: false, message: 'Misión no encontrada' });
    }

    let validationCoords: { type: 'Point'; coordinates: number[] };
    if (lat && lng) {
      validationCoords = {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)]
      };
    } else if (mission.location) {
      // Fallback seguro: usa la ubicación de la propia misión si no venía en la petición
      validationCoords = mission.location;
    } else {
      validationCoords = {
        type: 'Point',
        coordinates: [0, 0]
      };
    }

    // Crear la publicación

    const user = await User.findById(userId);

    if (user) {
      // Guardamos la misión en el historial del usuario si no estaba registrada
      if (!user.completedMissions.includes(missionId as any)) {
        user.completedMissions.push(missionId as any);
        await user.save();
      }
    }

    const newPublication = await Publication.create({
      userId,
      missionId,
      descriptionPub: descriptionPub.trim(),
      imageUrl,
      likes: [],
      validationCoords,
      completedAt: new Date()
    });

    await newPublication.populate([
      { path: 'userId', select: 'username level avatarUrl' },
      { path: 'missionId', select: 'title municipality xpReward' }
    ]);

    // Otorgar recompensas al usuario por completar la misión

    const xpReward = mission.xpReward || 0;
    const coinsReward = (mission as any).coinReward || (mission as any).coins || 0;
    const municipality = mission.municipality;

    const rewardResult = await grantRewardsToUser(userId, xpReward, coinsReward, municipality);

    return res.status(201).json({
      success: true,
      message: 'Misión publicada en el Muro Guanche y recompensa asignada :)',
      data: {
        ...newPublication.toObject(),
        likesCount: 0,
        commentsCount: 0,
        isLikedByMe: false
      },
      reward: {
        xpAdded: rewardResult.xpAdded,
        coinsAdded: rewardResult.coinsAdded,
        leveledUp: rewardResult.leveledUp,
        previousLevel: rewardResult.previousLevel,
        newLevel: rewardResult.newLevel,
        nextLevelXp: rewardResult.nextLevelXp,
        rankName: rewardResult.rankName,
        currentCoins: rewardResult.user.coins
      }
    });
  } catch (error) {
    console.error('Error al crear la publicación:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};