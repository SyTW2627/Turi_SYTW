import type { Response } from 'express';
import Publication from '../models/Publication.js';
import Comment from '../models/Comment.js';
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