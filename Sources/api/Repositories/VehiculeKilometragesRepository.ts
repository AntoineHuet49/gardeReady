import { Users, VehiculeKilometrages, Vehicules } from "~~/Models";

export class VehiculeKilometragesRepository {
    public static async GetByVehicule(vehiculeId: number) {
        const rows = await VehiculeKilometrages.findAll({
            where: { vehicule_id: vehiculeId },
            include: [{ model: Users, as: "user", attributes: ["id", "firstname", "lastname"] }],
            order: [["created_at", "DESC"], ["id", "DESC"]],
        });
        return rows.map((row) => row.get({ plain: true }));
    }

    public static async VehiculeExists(id: number) {
        return (await Vehicules.count({ where: { id } })) > 0;
    }

    /** Plus grand kilométrage relevé pour ce véhicule (null si aucun relevé). */
    public static async GetMax(vehiculeId: number): Promise<number | null> {
        return (await VehiculeKilometrages.max("kilometrage", { where: { vehicule_id: vehiculeId } })) ?? null;
    }

    /** Met à jour un relevé ; renvoie false s'il n'existe pas. */
    public static async Update(id: number, data: { kilometrage: number; motif: string | null }) {
        const [count] = await VehiculeKilometrages.update(data, { where: { id } });
        return count > 0;
    }

    public static async Delete(id: number) {
        return (await VehiculeKilometrages.destroy({ where: { id } })) > 0;
    }

    public static async Create(data: { vehicule_id: number; user_id: number; kilometrage: number; motif: string | null }) {
        return (await VehiculeKilometrages.create(data)).get({ plain: true });
    }
}
