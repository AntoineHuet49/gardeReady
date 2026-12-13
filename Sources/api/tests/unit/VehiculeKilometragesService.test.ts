import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpCode } from '~~/Helpers/HttpCode';
import { VehiculeKilometragesRepository } from '~~/Repositories/VehiculeKilometragesRepository';
import { VehiculeKilometragesService } from '~~/Services/VehiculeKilometragesService';

vi.mock('~~/Repositories/VehiculeKilometragesRepository', () => ({
    VehiculeKilometragesRepository: { GetByVehicule: vi.fn(), VehiculeExists: vi.fn(), Create: vi.fn(), GetMax: vi.fn(), Update: vi.fn(), Delete: vi.fn() },
}));
const repo = vi.mocked(VehiculeKilometragesRepository);

beforeEach(() => {
    vi.clearAllMocks();
    repo.VehiculeExists.mockResolvedValue(true);
    repo.GetMax.mockResolvedValue(null);
});

describe('VehiculeKilometragesService', () => {
    it('add : retire les espaces du motif et stocke null si vide', async () => {
        await VehiculeKilometragesService.add(1, 2, 500, '  Manœuvre ');
        expect(repo.Create).toHaveBeenCalledWith({ vehicule_id: 1, user_id: 2, kilometrage: 500, motif: 'Manœuvre' });
        await VehiculeKilometragesService.add(1, 2, 500, '   ');
        expect(repo.Create).toHaveBeenLastCalledWith({ vehicule_id: 1, user_id: 2, kilometrage: 500, motif: null });
    });

    it('véhicule inexistant : 404 sans écriture', async () => {
        repo.VehiculeExists.mockResolvedValue(false);
        const result = await VehiculeKilometragesService.add(1, 2, 500);
        expect(result.success).toBe(false);
        expect(result.errors).toBe(HttpCode.NotFound);
        expect(repo.Create).not.toHaveBeenCalled();
        expect((await VehiculeKilometragesService.getHistory(1)).errors).toBe(HttpCode.NotFound);
    });

    it('add : refuse un kilométrage inférieur au dernier relevé, accepte égal ou supérieur', async () => {
        repo.GetMax.mockResolvedValue(12000);
        const refused = await VehiculeKilometragesService.add(1, 2, 11999);
        expect(refused.success).toBe(false);
        expect(refused.errors).toBe(HttpCode.BadRequest);
        expect(refused.message).toContain('12');
        expect(repo.Create).not.toHaveBeenCalled();

        expect((await VehiculeKilometragesService.add(1, 2, 12000)).success).toBe(true);
        expect((await VehiculeKilometragesService.add(1, 2, 12050)).success).toBe(true);
    });

    it('update / remove : 404 si le relevé n’existe pas', async () => {
        repo.Update.mockResolvedValue(false);
        repo.Delete.mockResolvedValue(false);
        expect((await VehiculeKilometragesService.update(9, 100)).errors).toBe(HttpCode.NotFound);
        expect((await VehiculeKilometragesService.remove(9)).errors).toBe(HttpCode.NotFound);
    });

    it('update : corrige sans contrôle de cohérence et nettoie le motif', async () => {
        repo.Update.mockResolvedValue(true);
        expect((await VehiculeKilometragesService.update(9, 5, '  ')).success).toBe(true);
        expect(repo.Update).toHaveBeenCalledWith(9, { kilometrage: 5, motif: null });
        expect(repo.GetMax).not.toHaveBeenCalled();
    });
});
