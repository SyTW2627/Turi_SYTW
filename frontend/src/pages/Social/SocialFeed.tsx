import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, ChevronRight, CircleCheck, Heart, ImageOff, MapPin, MessageCircle, Send, Trophy } from 'lucide-react';
import axios from 'axios';
import { cn } from '../../components/ui/cn';
import { Button, IconButton, buttonClass } from '../../components/ui/button';
import { Input } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { XpBadge } from '../../components/ui/badge';
import { EmptyState, ErrorState, LoadingState, Notice, Skeleton } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer, PageHeader } from '../../components/ui/page';
import { Spinner } from '../../components/ui/spinner';
import { toast } from '../../components/ui/toast';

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

/** Botón de acción de la barra inferior de cada publicación (me gusta, comentarios). */
const ACTION_CLASS =
  'inline-flex h-11 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold transition-colors duration-150 hover:bg-surface-muted';

/** Esqueleto con la forma de una publicación. */
const PublicationSkeleton = () => (
  <div className={cn(cardClass(), 'overflow-hidden')}>
    <div className="flex items-center gap-3 p-4">
      <Skeleton className="size-11 rounded-pill" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    <div className="aspect-[4/3] animate-pulse bg-line" />
    <div className="space-y-2 p-4">
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  </div>
);

export const SocialFeed = () => {
  const [publications, setPublications] = useState<IPublication[]>([]);
  const [, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  // Página cuya carga falló: se muestra el error y se para la carga infinita hasta reintentar
  const [failedPage, setFailedPage] = useState<number | null>(null);
  // Publicaciones cuya foto no ha cargado: se muestra un hueco neutro en lugar de la imagen rota
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());

  const [selectedPubForComments, setSelectedPubForComments] = useState<IPublication | null>(null);
  const [comments, setComments] = useState<IComment[]>([]);
  const [newComment, setNewComment] = useState<string>('');
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [commentsFailed, setCommentsFailed] = useState<boolean>(false);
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
      setFailedPage(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/social/feed?page=${pagNum}&limit=5`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const { data, pagination } = response.data;

      setPublications((prev) => (pagNum === 1 ? data : [...prev, ...data]));
      setHasMore(pagination.hasMore);
    } catch (error) {
      console.error('Error al cargar el feed:', error);
      setFailedPage(pagNum);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(1);
  }, [fetchFeed]);

  // Carga infinita al llegar al final de la lista
  const lastPublicationRef = useCallback(
    (node: HTMLElement | null) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        // Tras un fallo no se pide la página siguiente sola: evita repetir peticiones fallidas en bucle
        if (entries[0].isIntersecting && hasMore && failedPage === null) {
          setPage((prevPage) => {
            const nextPage = prevPage + 1;
            fetchFeed(nextPage);
            return nextPage;
          });
        }
      });

      if (node) observer.current.observe(node);
    },
    [loading, hasMore, failedPage, fetchFeed]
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
    setCommentsFailed(false);
    try {
      const res = await axios.get(`/api/social/publications/${publication._id}/comments`);
      setComments(res.data.data);
    } catch (error) {
      console.error('Error al cargar los comentarios:', error);
      setCommentsFailed(true);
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
      toast.error('No se ha podido publicar el comentario. Inténtalo de nuevo.');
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

  const renderFeed = () => {
    if (publications.length === 0) {
      if (loading) {
        return (
          <div role="status">
            <span className="sr-only">Cargando publicaciones...</span>
            <div aria-hidden="true" className="grid grid-cols-1 gap-5">
              <PublicationSkeleton />
              <PublicationSkeleton />
            </div>
          </div>
        );
      }
      if (failedPage !== null) {
        return (
          <ErrorState
            title="No se ha podido cargar el muro"
            description="Comprueba tu conexión y vuelve a intentarlo."
            onRetry={() => fetchFeed(1)}
          />
        );
      }
      return (
        <EmptyState
          icon={<Camera />}
          title="Aún no hay publicaciones"
          description="Completa una misión y sé el primero en compartir."
          action={
            <Link to="/misiones" className={buttonClass({ variant: 'secondary' })}>
              Ver misiones
            </Link>
          }
        />
      );
    }

    return (
      <div className="grid grid-cols-1 gap-5">
        {publications.map((pub, index) => {
          const isLastElement = index === publications.length - 1;
          const username = pub.userId?.username || 'Anónimo';
          return (
            <article
              key={pub._id}
              ref={isLastElement ? lastPublicationRef : null}
              className={cn(cardClass(), 'overflow-hidden')}
            >
              {/* Autor y misión */}
              <header className="flex items-start gap-3 p-4">
                <button
                  type="button"
                  onClick={() => handleGoToProfile(pub.userId)}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-control text-left"
                >
                  <img
                    src={getSafeImageUrl(pub.userId?.avatarUrl, pub.userId?.username || 'user')}
                    alt=""
                    className="size-11 shrink-0 rounded-pill bg-surface-muted object-cover"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold underline-offset-4 group-hover:underline">{username}</span>
                      <span className="shrink-0 rounded-[0.375rem] bg-surface-muted px-1.5 py-0.5 text-xs font-semibold text-ink-muted">
                        Nivel {pub.userId?.level || 1}
                      </span>
                    </span>
                    {pub.missionId && (
                      <span className="mt-0.5 flex items-start gap-1 text-sm text-ink-muted">
                        <MapPin size={14} className="mt-0.5 shrink-0" />
                        <span className="line-clamp-2">
                          {pub.missionId.title}, {pub.missionId.municipality}
                        </span>
                      </span>
                    )}
                  </span>
                </button>

                {pub.missionId?.xpReward ? <XpBadge value={pub.missionId.xpReward} className="mt-1 shrink-0" /> : null}
              </header>

              {/* Imagen de la publicación */}
              {pub.imageUrl && !pub.imageUrl.startsWith('file:///') && (
                <div className="relative aspect-[4/3] bg-surface-muted">
                  {brokenImages.has(pub._id) ? (
                    <div className="flex size-full flex-col items-center justify-center gap-2 text-sm text-ink-muted">
                      <ImageOff size={28} />
                      No se ha podido cargar la foto
                    </div>
                  ) : (
                    <img
                      src={pub.imageUrl}
                      alt={`Misión completada: ${pub.missionId?.title || 'Tenerife'}`}
                      loading="lazy"
                      onError={() => setBrokenImages((prev) => new Set(prev).add(pub._id))}
                      className="size-full object-cover"
                    />
                  )}
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-pill bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
                    <CircleCheck size={14} />
                    Ubicación verificada
                  </span>
                </div>
              )}

              {/* Texto de la descripción */}
              <p className="px-4 pt-3 text-sm leading-relaxed">
                <span className="mr-1.5 font-bold">{pub.userId?.username}</span>
                {pub.descriptionPub}
              </p>

              {/* Barra de likes y comentarios */}
              <footer className="mt-3 flex items-center justify-between gap-2 border-t border-line px-2 py-1">
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => handleLike(pub._id)}
                    aria-label={pub.isLikedByUser ? 'Quitar me gusta' : 'Dar me gusta'}
                    className={cn(ACTION_CLASS, pub.isLikedByUser ? 'text-danger' : 'text-ink-muted hover:text-ink')}
                  >
                    <Heart
                      size={20}
                      fill={pub.isLikedByUser ? 'currentColor' : 'none'}
                      className="transition-transform duration-150 active:scale-125"
                    />
                    <span className="tabular-nums">{pub.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCommentsModal(pub)}
                    className={cn(ACTION_CLASS, 'text-ink-muted hover:text-ink')}
                  >
                    <MessageCircle size={20} />
                    <span>
                      <span className="tabular-nums">{pub.commentsCount}</span>{' '}
                      {pub.commentsCount === 1 ? 'comentario' : 'comentarios'}
                    </span>
                    <span className="sr-only">. Abrir comentarios</span>
                  </button>
                </div>

                <time dateTime={pub.completedAt} className="pr-2 text-xs text-ink-muted">
                  {timeAgo(pub.completedAt)}
                </time>
              </footer>
            </article>
          );
        })}

        {loading && <LoadingState label="Cargando más publicaciones" className="py-6" />}

        {failedPage !== null && (
          <Notice tone="error" role="alert">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>No se han podido cargar más publicaciones.</span>
              <Button size="sm" variant="secondary" onClick={() => fetchFeed(failedPage)}>
                Reintentar
              </Button>
            </div>
          </Notice>
        )}

        {!hasMore && (
          <p className="py-4 text-center text-sm text-ink-muted">¡Has visto todas las publicaciones!</p>
        )}
      </div>
    );
  };

  return (
    <PageContainer width="sm">
      <PageHeader
        title="Muro Guanche"
        description="Misiones verificadas en tiempo real"
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={<Trophy size={16} className="text-coin-soft-ink" />}
            onClick={() => navigate('/ranking')}
          >
            <span>Ver Ranking</span>
            <ChevronRight size={16} className="-mr-1" />
          </Button>
        }
      />

      <div className="mt-6">{renderFeed()}</div>

      {/* Modal de Comentarios */}
      <Modal
        open={Boolean(selectedPubForComments)}
        onClose={() => setSelectedPubForComments(null)}
        closeLabel="Cerrar comentarios"
        title="Comentarios"
        description={selectedPubForComments?.missionId?.title}
        footer={
          <form onSubmit={postComment} className="flex w-full items-center gap-2">
            <Input
              type="text"
              aria-label="Escribe un comentario"
              placeholder="Escribe un comentario..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-w-0 flex-1"
            />
            <IconButton
              type="submit"
              variant="primary"
              label="Enviar comentario"
              icon={postingComment ? <Spinner size={18} /> : <Send size={18} />}
              disabled={postingComment || !newComment.trim()}
            />
          </form>
        }
      >
        <div className="min-h-40">
          {loadingComments ? (
            <LoadingState label="Cargando comentarios..." />
          ) : commentsFailed ? (
            <Notice tone="error" role="alert">
              No se han podido cargar los comentarios. Cierra y vuelve a abrirlos.
            </Notice>
          ) : comments.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">Sé el primero en comentar esta hazaña.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3">
              {comments.map((c) => (
                <li key={c._id} className="flex items-start gap-2.5">
                  {/* El avatar repite el enlace del nombre: fuera del orden de tabulación y oculto al lector */}
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => handleGoToProfile(c.userId)}
                    className="shrink-0 rounded-pill"
                  >
                    <img
                      src={getSafeImageUrl(c.userId?.avatarUrl, c.userId?.username || 'user')}
                      alt=""
                      className="size-9 rounded-pill bg-surface-muted object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1 rounded-card bg-surface-muted px-3 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleGoToProfile(c.userId)}
                        className="truncate rounded-[0.25rem] text-sm font-bold underline-offset-4 hover:underline"
                      >
                        {c.userId?.username}
                      </button>
                      <time dateTime={c.postedAt} className="shrink-0 text-xs text-ink-muted">
                        {timeAgo(c.postedAt)}
                      </time>
                    </div>
                    <p className="text-sm leading-normal break-words">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </PageContainer>
  );
};
