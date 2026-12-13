import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "../../App/Provider/UserProvider";
import { getAllVehicules } from "../../App/utils/Api/Vehicules";
import { useAddKilometrage, useKilometrageAdminMutations, useKilometrages } from "../../hooks/useKilometrages";
import Button from "../../Components/Button/button";
import ConfirmModal, { PendingConfirm } from "../../Components/Modal/ConfirmModal";
import { Kilometrage as Releve } from "../../Types/Kilometrage";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

function Kilometrage() {
    const { isAdmin } = useUser();
    const { data: vehicules = [] } = useQuery({
        queryKey: ["vehicules-list"],
        queryFn: () => getAllVehicules().then((response) => response.data),
    });
    const [vehiculeId, setVehiculeId] = useState<number | null>(null);
    const [kilometrage, setKilometrage] = useState("");
    const [motif, setMotif] = useState("");
    const add = useAddKilometrage();
    const { data: history = [] } = useKilometrages(vehiculeId, isAdmin);
    const { updateMutation, deleteMutation } = useKilometrageAdminMutations();
    // Ligne de l'historique en cours de correction (admin)
    const [editing, setEditing] = useState<{ id: number; kilometrage: string; motif: string } | null>(null);
    const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

    const startEdit = (h: Releve) => setEditing({ id: h.id, kilometrage: String(h.kilometrage), motif: h.motif ?? "" });
    const saveEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        updateMutation.mutate(
            { id: editing.id, kilometrage: Number(editing.kilometrage), motif: editing.motif.trim() || undefined },
            { onSuccess: () => setEditing(null) },
        );
    };
    const askDelete = (h: Releve) =>
        setPendingConfirm({
            message: `Supprimer le relevé de ${h.kilometrage.toLocaleString("fr-FR")} km ?`,
            onConfirm: () => deleteMutation.mutate(h.id),
        });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (vehiculeId === null) return;
        add.mutate(
            { vehiculeId, kilometrage: Number(kilometrage), motif: motif.trim() || undefined },
            { onSuccess: () => { setKilometrage(""); setMotif(""); } },
        );
    };

    return (
        <div className="w-full max-w-3xl px-4 pb-10 flex flex-col gap-8">
            <form onSubmit={submit} className="card bg-base-200 p-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                    Véhicule
                    <select className="select w-full" required value={vehiculeId ?? ""}
                        onChange={(e) => setVehiculeId(e.target.value ? Number(e.target.value) : null)}>
                        <option value="">Choisir un véhicule</option>
                        {vehicules.map((v) => <option key={v.id} value={v.id}>{v.name.toUpperCase()}</option>)}
                    </select>
                </label>
                <label className="flex flex-col gap-1">
                    Kilométrage (km)
                    <input className="input w-full" type="number" inputMode="numeric" min={0} step={1} required
                        value={kilometrage} onChange={(e) => setKilometrage(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1">
                    Motif (optionnel)
                    <input className="input w-full" type="text" maxLength={200} placeholder="Intervention, manœuvre…"
                        value={motif} onChange={(e) => setMotif(e.target.value)} />
                </label>
                <Button type="submit" text="Enregistrer" className="btn-primary" disabled={add.isPending || vehiculeId === null} />
            </form>

            {isAdmin && vehiculeId !== null && (
                <section aria-label="Historique">
                    <h2 className="text-2xl mb-2">Historique</h2>
                    {history.length === 0 ? (
                        <p className="opacity-70">Aucun relevé pour ce véhicule.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            {/* Formulaire hors du tableau (HTML invalide sinon) ; les champs de la ligne y sont rattachés via form= */}
                            <form id="edit-releve" onSubmit={saveEdit} />
                            <table className="table">
                                <thead><tr><th>Date</th><th>Km</th><th>Agent</th><th>Motif</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                <tbody>
                                    {history.map((h) => editing?.id === h.id ? (
                                        <tr key={h.id}>
                                            <td>{dateFormat.format(new Date(h.created_at))}</td>
                                            <td>
                                                <input form="edit-releve" aria-label="Kilométrage corrigé" className="input input-sm w-28" type="number"
                                                    inputMode="numeric" min={0} step={1} required value={editing.kilometrage}
                                                    onChange={(e) => setEditing({ ...editing, kilometrage: e.target.value })} />
                                            </td>
                                            <td>{h.user ? `${h.user.firstname} ${h.user.lastname}` : ""}</td>
                                            <td>
                                                <input form="edit-releve" aria-label="Motif corrigé" className="input input-sm w-40" type="text"
                                                    maxLength={200} value={editing.motif}
                                                    onChange={(e) => setEditing({ ...editing, motif: e.target.value })} />
                                            </td>
                                            <td className="whitespace-nowrap">
                                                <Button form="edit-releve" type="submit" text="✓" title="Enregistrer la correction"
                                                    className="btn-xs btn-primary" disabled={updateMutation.isPending} />
                                                <Button type="button" text="Annuler" className="btn-xs btn-ghost ml-1" onClick={() => setEditing(null)} />
                                            </td>
                                        </tr>
                                    ) : (
                                        <tr key={h.id}>
                                            <td>{dateFormat.format(new Date(h.created_at))}</td>
                                            <td>{h.kilometrage.toLocaleString("fr-FR")}</td>
                                            <td>{h.user ? `${h.user.firstname} ${h.user.lastname}` : ""}</td>
                                            <td>{h.motif}</td>
                                            <td className="whitespace-nowrap">
                                                <Button type="button" text="✎" title="Modifier ce relevé" className="btn-xs" onClick={() => startEdit(h)} />
                                                <Button type="button" text="✕" title="Supprimer ce relevé"
                                                    className="btn-xs ml-1 bg-red-100 text-red-700 border-red-200 hover:bg-red-200"
                                                    disabled={deleteMutation.isPending} onClick={() => askDelete(h)} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
            <ConfirmModal pending={pendingConfirm} onClose={() => setPendingConfirm(null)} />
        </div>
    );
}

export default Kilometrage;
