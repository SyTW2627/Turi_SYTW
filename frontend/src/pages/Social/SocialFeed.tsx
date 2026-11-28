import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  MapPin,
  Trophy,
  ChevronRight,
  CheckCircle,
  X,
  Send,
  Loader2,
} from 'lucide-react';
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
    _id?: string;
    username: string;
    avatarUrl?: string;
    level: number;
  };
  text: string;
  postedAt: string;
}

export const SocialFeed = () => {
  const [publications, setPublications] = useState<IPublication[]>([]);
  const [, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);

  const [selectedPubForComments, setSelectedPubForComments] = useState<IPublication | null>(null);
  const [comments, setComments] = useState<IComment[]>([]);
  const [newComment, setNewComment] = useState<string>('');
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [postingComment, setPostingComment] = useState<boolean>(false);

  const observer = useRef<IntersectionObserver | null>(null);
  const navigate = useNavigate();

  const handleGoToProfile = (user?: string | { _id?: string }) => {
    const targetId = typeof user === 'object' ? user?._id : user;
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
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const { data, pagination } = response.data;

      setPublications((prev) => (pagNum === 1 ? data : [...prev, ...data]));
      setHasMore(pagination.hasMore);
    } catch (error) {
      console.error('Error al cargar el feed:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(1);
  }, [fetchFeed]);

  // Carga infinita al llegar al final de la lista
  const lastPublicationRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => {
            const nextPage = prevPage + 1;
            fetchFeed(nextPage);
            return nextPage;
          });
        }
      });

      if (node) observer.current.observe(node);
    },
    [loading, hasMore, fetchFeed]
  );

  const handleLike = async (publicationId: string) => {
    setPublications((prevPublications) =>
      prevPublications.map((pub) => {
        if (pub._id === publicationId) {
          const isLiked = pub.isLikedByUser;
          return {
            ...pub,
            isLikedByUser: !isLiked,
            likesCount: isLiked ? pub.likesCount - 1 : pub.likesCount + 1,
          };
        }
        return pub;
      })
    );

    try {
      const res = await axios.post(`/api/social/publications/${publicationId}/like`);
      const { likesCount, isLikedByUser } = res.data.data;
      setPublications((prevPublications) =>
        prevPublications.map((pub) =>
          pub._id === publicationId ? { ...pub, likesCount, isLikedByUser } : pub
        )
      );
    } catch (error) {
      console.error('Error al actualizar el like:', error);
      fetchFeed(1);
    }
  };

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
      setNewComment('');
      setPublications((prevPublications) =>
        prevPublications.map((pub) =>
          pub._id === selectedPubForComments._id
            ? { ...pub, commentsCount: pub.commentsCount + 1 }
            : pub
        )
      );
    } catch (error) {
      console.error('Error al publicar el comentario:', error);
    } finally {
      setPostingComment(false);
    }
  };

  const timeAgo = (dateStr: string) => {
    const diffMinutes = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 60000);
    if (diffMinutes < 1) return 'Justo ahora';
    if (diffMinutes < 60) return `Hace ${diffMinutes} min`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours === 1) return 'Hace 1 hora';
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    return `Hace ${Math.floor(diffHours / 24)} días`;
  };

  const getSafeImageUrl = (url?: string, fallbackSeed = 'avatar') => {
    if (!url || url.startsWith('file:///')) {
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${fallbackSeed}`;
    }
    return url;
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Cabecera centrada */}
      <div className="sticky top-0 bg-slate-50/95 backdrop-blur-md z-10 border-b border-slate-200/80">
        <div className="max-w-2xl mx-auto px-4 sm:px-5 py-4 flex justify-between items-center gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1a1f36] tracking-tight">
              Muro Guanche
            </h1>
            <p className="text-slate-600 text-xs font-medium mt-0.5">
              Misiones verificadas en tiempo real
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/ranking')}
            className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow-sm transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 shrink-0"
          >
            <Trophy size={15} className="text-amber-600" aria-hidden="true" />
            <span>Ver Ranking</span>
            <ChevronRight size={15} className="text-amber-600" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Contenedor principal centrado */}
      <div className="max-w-2xl mx-auto px-4 sm:px-5 mt-5">
        {!loading && publications.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center mt-6 shadow-sm">
            <p className="text-slate-700 font-bold text-base mb-1">Aún no hay publicaciones</p>
            <p className="text-slate-500 text-xs">
              Completa una misión y sé el primero en compartir.
            </p>
          </div>
        )}

        {/* Lista de Publicaciones */}
        <div className="flex flex-col gap-5">
          {publications.map((pub, index) => {
            const isLastElement = index === publications.length - 1;
            return (
              <article
                key={pub._id}
                ref={isLastElement ? lastPublicationRef : null}
                className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-200/70"
              >
                {/* Header del Post */}
                <div className="flex justify-between items-start gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => handleGoToProfile(pub.userId)}
                    className="flex gap-3 items-center text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl"
                  >
                    <img
                      src={getSafeImageUrl(pub.userId?.avatarUrl, pub.userId?.username || 'user')}
                      alt={pub.userId?.username || 'Usuario'}
                      className="w-11 h-11 rounded-full object-cover bg-slate-100 group-hover:ring-2 group-hover:ring-emerald-500 transition-all shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-extrabold text-[#1a1f36] text-[14px] group-hover:text-emerald-600 transition-colors">
                          {pub.userId?.username || 'Anónimo'}
                        </span>
                        <span className="bg-[#1a1f36] text-white text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                          NV. {pub.userId?.level || 1}
                        </span>
                      </div>
                      {pub.missionId && (
                        <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1 leading-tight">
                          <MapPin size={12} className="shrink-0 text-red-500 fill-red-500" aria-hidden="true" />
                          <span>
                            {pub.missionId.title},{' '}
                            <span className="text-emerald-600">{pub.missionId.municipality}</span>
                          </span>
                        </p>
                      )}
                    </div>
                  </button>

                  {pub.missionId?.xpReward && (
                    <div className="bg-purple-100 text-purple-800 text-[11px] font-extrabold px-2.5 py-1 rounded-lg shrink-0">
                      +{pub.missionId.xpReward} XP
                    </div>
                  )}
                </div>

                {/* Imagen de la publicación */}
                {pub.imageUrl && !pub.imageUrl.startsWith('file:///') && (
                  <div className="relative rounded-[18px] overflow-hidden mb-3 aspect-[4/3] bg-slate-100">
                    <img
                      src={pub.imageUrl}
                      alt={`Misión completada: ${pub.missionId?.title || 'Tenerife'}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 right-3 bg-[#1a1f36]/85 backdrop-blur-sm text-white text-[11px] px-2.5 py-1 rounded-xl font-bold flex items-center gap-1">
                      <CheckCircle size={12} className="text-emerald-400" aria-hidden="true" />
                      GPS Verificado
                    </div>
                  </div>
                )}

                {/* Texto de la descripción */}
                <p className="text-sm text-slate-700 leading-relaxed mb-3 px-1">
                  <span className="font-extrabold text-[#1a1f36] mr-1.5">
                    {pub.userId?.username}
                  </span>
                  {pub.descriptionPub}
                </p>

                {/* Barra de likes y comentarios */}
                <div className="flex justify-between items-center px-1 border-t border-slate-100 pt-3">
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => handleLike(pub._id)}
                      aria-label={pub.isLikedByUser ? 'Quitar me gusta' : 'Dar me gusta'}
                      className={`flex items-center gap-1.5 text-sm font-bold transition-transform active:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-md ${
                        pub.isLikedByUser ? 'text-red-500' : 'text-slate-500 hover:text-red-500'
                      }`}
                    >
                      <Heart size={18} fill={pub.isLikedByUser ? 'currentColor' : 'none'} aria-hidden="true" />
                      <span>{pub.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openCommentsModal(pub)}
                      className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md"
                    >
                      <MessageCircle size={18} aria-hidden="true" />
                      <span>{pub.commentsCount} comentarios</span>
                    </button>
                  </div>

                  <span className="text-[11px] font-semibold text-slate-500">
                    {timeAgo(pub.completedAt)}
                  </span>
                </div>
              </article>
            );
          })}

          {loading && (
            <div className="flex justify-center p-4">
              <Loader2 size={24} className="animate-spin text-emerald-600" aria-label="Cargando más publicaciones" />
            </div>
          )}

          {!hasMore && publications.length > 0 && (
            <p className="text-center text-xs font-semibold text-slate-500 my-4">
              ¡Has visto todas las publicaciones!
            </p>
          )}
        </div>
      </div>

      {/* Modal de Comentarios */}
      {selectedPubForComments && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comments-modal-title"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex justify-center items-end sm:items-center p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl flex flex-col h-[75vh] max-h-[600px]">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-3">
              <h2 id="comments-modal-title" className="font-extrabold text-slate-800 text-base">
                Comentarios
              </h2>
              <button
                type="button"
                onClick={() => setSelectedPubForComments(null)}
                aria-label="Cerrar comentarios"
                className="p-1.5 text-slate-500 hover:text-slate-700 bg-slate-100 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
              {loadingComments ? (
                <div className="flex justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-emerald-600" />
                </div>
              ) : comments.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  Sé el primero en comentar esta hazaña.
                </p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl">
                    <img
                      src={getSafeImageUrl(c.userId?.avatarUrl, c.userId?.username || 'user')}
                      alt={c.userId?.username || 'Usuario'}
                      onClick={() => handleGoToProfile(c.userId)}
                      className="w-8 h-8 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-emerald-500 transition-all shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                        <button
                          type="button"
                          onClick={() => handleGoToProfile(c.userId)}
                          className="font-bold text-xs text-slate-800 hover:text-emerald-600 transition-colors"
                        >
                          {c.userId?.username}
                        </button>
                        <span className="text-[10px] text-slate-500">{timeAgo(c.postedAt)}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-normal">{c.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={postComment} className="flex items-center gap-2 border-t border-slate-100 pt-3 mt-2">
              <input
                type="text"
                aria-label="Escribe un comentario"
                placeholder="Escribe un comentario..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 bg-slate-100 text-xs font-medium text-slate-800 rounded-full px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                aria-label="Enviar comentario"
                disabled={postingComment || !newComment.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-full disabled:bg-slate-300 transition-colors"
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