import { Request, Response } from "express";
import { HttpCode } from "~~/Helpers/HttpCode";
import { OperationResult } from "~~/Helpers/OperationResult";
import { VehiculeKilometragesService } from "~~/Services/VehiculeKilometragesService";

const MAX_KM = 2_000_000; // garde-fou contre les fautes de frappe (et le INT Postgres)
const MAX_MOTIF = 200;

/** Valide { kilometrage, motif } du body ; renvoie le message d'erreur, ou null si valide. */
function invalidBody(body: { kilometrage?: unknown; motif?: unknown }): string | null {
    const { kilometrage, motif } = body;
    if (!Number.isInteger(kilometrage) || (kilometrage as number) < 0 || (kilometrage as number) > MAX_KM) {
        return "Kilométrage invalide (entier positif)";
    }
    if (motif != null && (typeof motif !== "string" || motif.length > MAX_MOTIF)) {
        return `Motif invalide (${MAX_MOTIF} caractères maximum)`;
    }
    return null;
}

function send(res: Response, result: OperationResult<unknown>, status: HttpCode) {
    if (!result.success) {
        res.status(result.errors ?? HttpCode.BadRequest).json({ message: result.message });
        return;
    }
    if (status === HttpCode.NoContent) res.sendStatus(status);
    else res.status(status).json(result.data);
}

export class VehiculeKilometragesController {
    public static getHistory = async (req: Request, res: Response) => {
        try {
            send(res, await VehiculeKilometragesService.getHistory(Number(req.params.id)), HttpCode.Ok);
        } catch (error) {
            console.error("Erreur lors de la récupération de l'historique kilométrique:", error);
            res.status(HttpCode.InternalServerError).json({ message: "Erreur lors de la récupération de l'historique" });
        }
    };

    public static add = async (req: Request, res: Response) => {
        try {
            const body = req.body ?? {};
            const id = Number(req.params.id);
            const error = Number.isInteger(id) ? invalidBody(body) : "Véhicule invalide";
            if (error) {
                res.status(HttpCode.BadRequest).json({ message: error });
                return;
            }
            send(res, await VehiculeKilometragesService.add(id, req.user!.id, body.kilometrage, body.motif ?? undefined), HttpCode.Created);
        } catch (error) {
            console.error("Erreur lors de l'enregistrement du kilométrage:", error);
            res.status(HttpCode.InternalServerError).json({ message: "Erreur lors de l'enregistrement du kilométrage" });
        }
    };

    // Admin : corriger un relevé erroné
    public static update = async (req: Request, res: Response) => {
        try {
            const body = req.body ?? {};
            const id = Number(req.params.id);
            const error = Number.isInteger(id) ? invalidBody(body) : "Relevé invalide";
            if (error) {
                res.status(HttpCode.BadRequest).json({ message: error });
                return;
            }
            send(res, await VehiculeKilometragesService.update(id, body.kilometrage, body.motif ?? undefined), HttpCode.NoContent);
        } catch (error) {
            console.error("Erreur lors de la modification du relevé:", error);
            res.status(HttpCode.InternalServerError).json({ message: "Erreur lors de la modification du relevé" });
        }
    };

    // Admin : supprimer un relevé erroné
    public static remove = async (req: Request, res: Response) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id)) {
                res.status(HttpCode.BadRequest).json({ message: "Relevé invalide" });
                return;
            }
            send(res, await VehiculeKilometragesService.remove(id), HttpCode.NoContent);
        } catch (error) {
            console.error("Erreur lors de la suppression du relevé:", error);
            res.status(HttpCode.InternalServerError).json({ message: "Erreur lors de la suppression du relevé" });
        }
    };
}
