import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, MapPin, Flame, CheckCircle, X, Send, Loader2 } from 'lucide-react';
import axios from 'axios';

interface IPublication {
  _id: string;
  userId: {
    _id: string;
    username: string;
    level: number;
    avatarUrl?: string;
  };
  missionId: {
    title: string;
    municipality: string;
    xpReward: number;
  };
  imageUrl?: string;
  descriptionPub: string;
  likesCount: number;
  commentsCount: number;
  isLikedByUser: boolean;
  completedAt: string;
}

interface IComment {
  _id: string;
  userId: {
    username: string;
    avatarUrl?: string;
    level: number;
  };
  text: string;
  postedAt: string;
}

export const SocialFeed = () => {
  const [publications, setPublications] = useState<IPublication[]>([]);  // Estado para almacenar las publicaciones
  const [, setPage] = useState<number>(1);  // Estado para la paginación
  const [hasMore, setHasMore] = useState<boolean>(true);  // Estado para saber si hay más publicaciones
  const [loading, setLoading] = useState<boolean>(false);  // Estado para el indicador de carga

  const [selectedPubForComments, setSelectedPubForComments] = useState<IPublication | null>(null);  // Estado para la publicación seleccionada para ver comentarios
  const [comments, setComments] = useState<IComment[]>([]);  // Estado para almacenar los comentarios de la publicación
  const [newComment, setNewComment] = useState<string>('');  // Estado para el nuevo comentario
  const [loadingComments, setLoadingComments] = useState<boolean>(false);  // Estado para el indicador de carga de comentarios
  const [postingComment, setPostingComment] = useState<boolean>(false);  // Estado para el indicador de carga al publicar un coment

  const observer = useRef<IntersectionObserver | null>(null);  // Observar la carga infinita

  const navigate = useNavigate();

  const handleGoToProfile = (userId?: any) => {
    const targetId = typeof userId === 'object' ? userId?._id : userId;
    if (targetId && targetId !== 'undefined') {
      navigate(`/perfil/${targetId}`);
    } else {
      console.warn('ID de usuario inválido');
    }
  };

  const fetchFeed = useCallback(async (pagNum: number) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/social/feed?page=${pagNum}&limit=5`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const { data, pagination } = response.data;

      setPublications((prev) => (pagNum === 1 ? data : [...prev, ...data]));  // Si es la primera página, reemplaza, si no, concatena
      setHasMore(pagination.hasMore);  // Actualiza si hay más publicaciones
    } catch (error) {
        console.error('Error al cargar el feed:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(1);  // Carga inicial del feed
  }, [fetchFeed]);

  // Detectar final de la lista para cargar más publicaciones
  const lastPublicationRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect(); // Desconectar el observador anterior si existe
    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        setPage((prevPage) => {
            const nextPage = prevPage + 1;
            fetchFeed(nextPage);
            return nextPage;
        });
      }
    });

    if (node) observer.current.observe(node);  // Observar el nodo actual
  }, [loading, hasMore, fetchFeed]);

  // manejar el like de una publicación
  const handleLike = async (publicationId: string) => {
    setPublications((prevPublications) =>
        prevPublications.map((pub) => {
            if (pub._id === publicationId) {
                const isLiked = pub.isLikedByUser;
                return {
                    ...pub,
                    isLikedByUser: !isLiked,
                    likesCount: isLiked ? pub.likesCount - 1 : pub.likesCount + 1
                };
            }
            return pub;
        })
    );

    try {
        const res = await axios.post(`/api/social/publications/${publicationId}/like`);
        const { likesCount, isLikedByUser } = res.data.data;
        setPublications((prevPublications) =>
            prevPublications.map((pub) => {
                if (pub._id === publicationId) {
                    return {
                        ...pub,
                        likesCount,
                        isLikedByUser: isLikedByUser
                    };
                }
                return pub;
            })
        );
    } catch (error) {
        console.error('Error al actualizar el like:', error);
        // Revertir el cambio en caso de error
        fetchFeed(1);  // Recargar el feed para reflejar el estado correcto
      }
  };

  // modal de comentarios
  const openCommentsModal = async (publication: IPublication) => {
    setSelectedPubForComments(publication);
    setLoadingComments(true);
    try {
        const res = await axios.get(`/api/social/publications/${publication._id}/comments`);
        setComments(res.data.data);
    } catch (error) {
        console.error('Error al cargar los comentarios:', error);
    } finally {
        setLoadingComments(false);
    }
  };

  // Publicación de un nuevo comentario
  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPubForComments || !newComment.trim()) return;
    try {
        setPostingComment(true);
        const res = await axios.post(
            `/api/social/publications/${selectedPubForComments._id}/comments`,
            { text: newComment }
        );
        setComments((prev) => [...prev, res.data.data]);
        setNewComment('');  // Limpiar el campo de comentario
        // Actualizar el contador de comentarios en la publicación
        setPublications((prevPublications) =>
            prevPublications.map((pub) => {
                if (pub._id === selectedPubForComments._id) {
                    return {
                        ...pub,
                        commentsCount: pub.commentsCount + 1
                    };
                }
                return pub;
            })
        );
    } catch (error) {
        console.error('Error al publicar el comentario:', error);
    } finally {
        setPostingComment(false);
    }
  };

  // Tiempo relativo para mostrar

  const timeAgo = (dateStr: string) => {
    const diffMinutes = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 60000);  // Diferencia en minutos
    if (diffMinutes < 1) return 'Justo ahora';
    if (diffMinutes < 60) return `Hace ${diffMinutes} minutos`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours == 1) return 'Hace 1 hora';
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    return `Hace ${Math.floor(diffHours / 24)} días`;
  };

const getSafeImageUrl = (url?: string, fallbackSeed: string = 'avatar') => {
  if (!url || url.startsWith('file:///')) {
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${fallbackSeed}`;
  }
  return url;
};

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-28">
      {/* Cabecera idéntica al mockup */}
      <div className="px-5 py-5 flex justify-between items-center sticky top-0 bg-slate-50/90 backdrop-blur-md z-10 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1a1f36] tracking-tight">Muro Guanche</h1>
          <p className="text-[#6b7280] text-xs font-medium mt-0.5">Misiones verificadas en tiempo real</p>
        </div>
        <button className="bg-green-50 text-green-600 border border-green-200 px-3 py-1.5 rounded-full font-bold text-[11px] flex items-center gap-1.5 shadow-sm">
          <Flame size={14} className="text-orange-500 fill-orange-500" /> Top isleño
        </button>
      </div>

      {!loading && publications.length === 0 && (
        <div className="flex flex-col items-center justify-center p-8 text-center mt-12">
          <p className="text-slate-500 font-bold text-base mb-1">Aún no hay publicaciones</p>
          <p className="text-slate-400 text-xs">Completa una misión y sé el primero en compartir.</p>
        </div>
      )}

      {/* Lista de Publicaciones */}
      <div className="flex flex-col gap-5 px-4 mt-4">
        {publications.map((pub, index) => {
          const isLastElement = index === publications.length - 1;
          return (
            <div
              key={pub._id}
              ref={isLastElement ? lastPublicationRef : null}
              className="bg-white rounded-[28px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100"
            >
              {/* Header del Post */}
                <div className="flex justify-between items-start mb-3">
                <div 
                    onClick={() => handleGoToProfile(pub.userId)}
                    className="flex gap-3 items-center cursor-pointer group"
                >
                    <img
                    src={getSafeImageUrl(pub.userId?.avatarUrl, pub.userId?.username || 'user')}
                    alt={pub.userId?.username || 'Usuario'}
                    className="w-11 h-11 rounded-full object-cover bg-slate-100 group-hover:ring-2 group-hover:ring-green-500 transition-all"
                    />
                    <div>
                    <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-extrabold text-[#1a1f36] text-[14px] group-hover:text-green-600 transition-colors">
                        {pub.userId?.username || 'Anónimo'}
                        </span>
                        <span className="bg-[#1a1f36] text-white text-[9px] px-1.5 py-0.5 rounded-md font-bold">
                        NV. {pub.userId?.level || 1}
                        </span>
                    </div>
                    {pub.missionId && (
                        <p className="text-xs font-semibold text-green-600 flex items-center gap-1 leading-tight">
                        <MapPin size={12} className="shrink-0 text-red-500 fill-red-500" />
                        <span>{pub.missionId.title}, <span className="text-green-500">{pub.missionId.municipality}</span></span>
                        </p>
                    )}
                    </div>
                </div>

                {pub.missionId?.xpReward && (
                    <div className="bg-purple-100 text-purple-700 text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                    +{pub.missionId.xpReward} XP
                    </div>
                )}
                </div>
              {/* Imagen de la publicación */}
              {pub.imageUrl && !pub.imageUrl.startsWith('file:///') && (
                <div className="relative rounded-[20px] overflow-hidden mb-3 aspect-[4/3] bg-slate-100">
                  <img src={pub.imageUrl} alt="Misión completada" className="w-full h-full object-cover" />
                  <div className="absolute bottom-3 right-3 bg-[#1a1f36]/80 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-xl font-bold flex items-center gap-1">
                    <CheckCircle size={12} className="text-white" /> GPS Verificado
                  </div>
                </div>
              )}

              {/* Texto de la descripción */}
              <p className="text-sm text-[#4b5563] leading-relaxed mb-3 px-1">
                <span className="font-extrabold text-[#1a1f36] mr-1.5">{pub.userId?.username}</span>
                {pub.descriptionPub}
              </p>

              {/* Barra de likes y comentarios */}
              <div className="flex justify-between items-center px-1 border-t border-slate-50 pt-3">
                <div className="flex gap-4">
                  <button
                    onClick={() => handleLike(pub._id)}
                    className={`flex items-center gap-1.5 text-sm font-bold transition-transform active:scale-125 ${
                      pub.isLikedByUser ? 'text-red-500' : 'text-slate-400 hover:text-red-500'
                    }`}
                  >
                    <Heart size={18} fill={pub.isLikedByUser ? 'currentColor' : 'none'} />
                    <span>{pub.likesCount}</span>
                  </button>

                  <button
                    onClick={() => openCommentsModal(pub)}
                    className="flex items-center gap-1.5 text-sm font-bold text-slate-400 hover:text-slate-700"
                  >
                    <MessageCircle size={18} />
                    <span>{pub.commentsCount} comentarios</span>
                  </button>
                </div>

                <span className="text-[11px] font-semibold text-slate-400">{timeAgo(pub.completedAt)}</span>
              </div>
            </div>
          );
        })}

        {/* Spinner de carga al hacer scroll */}
        {loading && (
          <div className="flex justify-center p-4">
            <Loader2 size={24} className="animate-spin text-green-500" />
          </div>
        )}

        {!hasMore && publications.length > 0 && (
          <p className="text-center text-xs font-semibold text-slate-400 my-4">¡Has visto todas las publicaciones!</p>
        )}
      </div>

      {/* Modal de Comentarios */}
      {selectedPubForComments && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex justify-center items-end sm:items-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl flex flex-col h-[75vh] max-h-[600px] animate-in slide-in-from-bottom duration-200">
            {/* Header del Modal */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-3">
              <h3 className="font-extrabold text-slate-800 text-base">Comentarios</h3>
              <button
                onClick={() => setSelectedPubForComments(null)}
                className="p-1 text-slate-400 hover:text-slate-600 bg-slate-100 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            {/* Lista de Comentarios */}
            <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
              {loadingComments ? (
                <div className="flex justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-green-500" />
                </div>
              ) : comments.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-8">Sé el primero en comentar esta hazaña.</p>
              ) : (
                comments.map((c: any) => (
                  <div key={c._id} className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl">
                      <img
                      src={getSafeImageUrl(c.userId?.avatarUrl, c.userId?.username || 'user')}
                      alt={c.userId?.username || 'Usuario'}
                      onClick={() => handleGoToProfile(c.userId)}
                      className="w-8 h-8 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-green-500 transition-all"
                      />
                      <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                          <span 
                          onClick={() => handleGoToProfile(c.userId?._id)}
                          className="font-bold text-xs text-slate-800 cursor-pointer hover:text-green-600 transition-colors"
                          >
                          {c.userId?.username}
                          </span>
                          <span className="text-[10px] text-slate-400">{timeAgo(c.postedAt)}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-normal">{c.text}</p>
                      </div>
                  </div>
                ))
              )}
            </div>

            {/* Input de Nuevo Comentario */}
            <form onSubmit={postComment} className="flex items-center gap-2 border-t border-slate-100 pt-3 mt-2">
              <input
                type="text"
                placeholder="Escribe un comentario..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 bg-slate-100 text-xs font-medium text-slate-800 rounded-full px-4 py-2.5 outline-none focus:ring-1 focus:ring-green-500"
              />
              <button
                type="submit"
                disabled={postingComment || !newComment.trim()}
                className="bg-green-500 text-white p-2.5 rounded-full disabled:bg-slate-300 transition-colors"
              >
                {postingComment ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};