import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import {
  getMissions,
  getMissionById,
  createMission,
  updateMission,
  deleteMission,
} from '../../src/controllers/missionsController.js';
import Mission from '../../src/models/Mission.js';

vi.mock('../../src/models/Mission.js');
vi.mock('../../src/models/Business.js', () => ({}));

const mockResponse = () => {
  const res = {} as Response;
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('missionsController (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getMissions debe devolver 200 y la lista de misiones', async () => {
    const fakeMissions = [{ _id: '1', title: 'Teide' }];
    const populateMock = vi.fn().mockResolvedValue(fakeMissions);
    vi.mocked(Mission.find).mockReturnValue({ populate: populateMock } as any);

    const req = {} as Request;
    const res = mockResponse();

    await getMissions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(fakeMissions);
  });

  it('getMissionById debe devolver 404 si la misión no existe', async () => {
    const populateMock = vi.fn().mockResolvedValue(null);
    vi.mocked(Mission.findById).mockReturnValue({ populate: populateMock } as any);

    const req = { params: { id: 'no-existe' } } as unknown as Request;
    const res = mockResponse();

    await getMissionById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Misión no encontrada' });
  });

  it('createMission debe crear la misión, limpiar sponsorId vacío y devolver 201', async () => {
    const createdDoc = {
      _id: '123',
      title: 'Anaga',
      populate: vi.fn().mockResolvedValue({ _id: '123', title: 'Anaga' }),
    };
    vi.mocked(Mission.create).mockResolvedValue(createdDoc as any);

    const req = {
      body: { title: 'Anaga', sponsorId: '' },
    } as Request;
    const res = mockResponse();

    await createMission(req, res);

    // Verifica que se eliminó sponsorId vacío antes de llamar a create
    expect(Mission.create).toHaveBeenCalledWith({ title: 'Anaga' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ _id: '123', title: 'Anaga' });
  });

  it('updateMission debe devolver 200 con la misión actualizada', async () => {
    const updated = { _id: '123', title: 'Anaga Editada' };
    const populateMock = vi.fn().mockResolvedValue(updated);
    vi.mocked(Mission.findByIdAndUpdate).mockReturnValue({ populate: populateMock } as any);

    const req = {
      params: { id: '123' },
      body: { title: 'Anaga Editada' },
    } as unknown as Request;
    const res = mockResponse();

    await updateMission(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(updated);
  });

  it('deleteMission debe devolver 200 al eliminar una misión existente', async () => {
    vi.mocked(Mission.findByIdAndDelete).mockResolvedValue({ _id: '123' } as any);

    const req = { params: { id: '123' } } as unknown as Request;
    const res = mockResponse();

    await deleteMission(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Misión eliminada correctamente',
      id: '123',
    });
  });

  it('deleteMission debe devolver 404 si la misión a borrar no existe', async () => {
    vi.mocked(Mission.findByIdAndDelete).mockResolvedValue(null);

    const req = { params: { id: '999' } } as unknown as Request;
    const res = mockResponse();

    await deleteMission(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});