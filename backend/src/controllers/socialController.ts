import type { Response } from 'express';
import Publication from '../models/Publication.js';
import Comment from '../models/Comment.js';
import Mission from '../models/Mission.js';
import { completeMissionForUser, parseCoordinates } from '../services/xpEngine.js';
import type { AuthRequest } from '../middlewares/authMiddleware.js';

export const getFeed = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 5;
    const skip = (page - 1) * limit; // Calcular el número de documentos a saltar para la paginación

    // Más recientes primero (Publication no tiene timestamps: la fecha es completedAt)
    const publications = await Publication.find()
      .sort({ completedAt: -1 })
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
        { returnDocument: 'after' }
      );
    } else {
      // Si no le dio like, lo agregamos
      updatedPublication = await Publication.findByIdAndUpdate(
        publicationId,
        { $addToSet: { likes: userId } },
        { returnDocument: 'after' }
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

    if (!userId || typeof publicationId !== 'string') {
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

    const coords = parseCoordinates(lat, lng);
    if (!coords) {
      return res.status(400).json({ success: false, message: 'Se necesita tu ubicación para completar la misión' });
    }

    // Valida el radio, marca la misión como completada (una sola vez) y da la recompensa
    const completion = await completeMissionForUser(userId, mission, coords);
    if (completion.status === 'out_of_range') {
      return res.status(403).json({ success: false, message: 'Estás fuera del radio de la misión' });
    }
    if (completion.status === 'already_completed') {
      return res.status(409).json({ success: false, message: 'Ya completaste esta misión' });
    }
    const rewardResult = completion.reward;

    const newPublication = await Publication.create({
      userId,
      missionId,
      descriptionPub: descriptionPub.trim(),
      imageUrl,
      likes: [],
      validationCoords: { type: 'Point', coordinates: [coords.lng, coords.lat] },
      completedAt: new Date()
    });

    await newPublication.populate([
      { path: 'userId', select: 'username level avatarUrl' },
      { path: 'missionId', select: 'title municipality xpReward' }
    ]);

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