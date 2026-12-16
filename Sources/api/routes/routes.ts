import express from 'express';
import { AuthController } from '~~/Controllers/AuthController';
import { GardeController } from '~~/Controllers/GardeController';
import { VehiculeAssignmentsController } from '~~/Controllers/VehiculeAssignmentsController';
import { UsersController } from '~~/Controllers/UsersController';
import VehiculesController from '~~/Controllers/VehiculesController';
import ElementsController from '~~/Controllers/ElementsController';
import SectionsController from '~~/Controllers/SectionsController';
import { VehiculeKilometragesController } from '~~/Controllers/VehiculeKilometragesController';
import { FeedbackController } from '~~/Controllers/FeedbackController';
import { verifyToken, requireAdmin } from '~~/Middlewares/AuthMiddleware';
import { requireAuthProvider } from '~~/Utils/AuthProvider';

const router = express.Router();

// Default route
router.get("/", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify({ status: "ok", version: "1.0" }));
});

// Auth (publiques) - un seul provider actif à la fois, voir AUTH_PROVIDER / docs/AZURE_AD_SETUP.md
// Le provider actif est vérifié à chaque requête (requireAuthProvider), pas à l'import de ce
// fichier, pour ne pas dépendre de l'ordre de chargement de dotenv dans app.ts.
router.get("/auth/provider", AuthController.getAuthProvider)
router.post("/auth/login", requireAuthProvider("local"), AuthController.login)
router.get("/auth/me", verifyToken, AuthController.me)
router.post("/auth/logout", AuthController.logout)
router.post("/auth/set-password", requireAuthProvider("local"), AuthController.setPassword)
router.get("/auth/microsoft/login", requireAuthProvider("microsoft"), AuthController.redirectToMicrosoft)
router.get("/auth/microsoft/callback", requireAuthProvider("microsoft"), AuthController.microsoftCallback)

// Vehicules (protégées - authentification requise)
router.get('/vehicules', verifyToken, VehiculesController.getAllVehicules);
router.get('/vehicules/verifications', verifyToken, VehiculesController.getVerifications); // avant /:id
router.get('/vehicules/verifications/mine', verifyToken, VehiculesController.getMyVerifications);
router.get('/vehicules/verifications/:id/pdf', verifyToken, VehiculesController.downloadVerificationPdf);
router.get('/vehicules/:id', verifyToken, VehiculesController.getOneVehiculeWithElements);
router.post('/vehicules', verifyToken, requireAdmin, VehiculesController.addVehicule);
router.put('/vehicules/:id', verifyToken, requireAdmin, VehiculesController.updateVehicule);
router.delete('/vehicules/:id', verifyToken, requireAdmin, VehiculesController.deleteVehicule);
router.post('/vehicules/verifications/:id', verifyToken, VehiculesController.validateVehicule);
// Suivi kilométrique : tout agent saisit un relevé, l'historique est réservé aux admins
router.post('/vehicules/:id/kilometrages', verifyToken, VehiculeKilometragesController.add);
router.get('/vehicules/:id/kilometrages', verifyToken, requireAdmin, VehiculeKilometragesController.getHistory);
router.put('/kilometrages/:id', verifyToken, requireAdmin, VehiculeKilometragesController.update);
router.delete('/kilometrages/:id', verifyToken, requireAdmin, VehiculeKilometragesController.remove);

// Elements (protégées - admin requis)
router.post('/elements', verifyToken, requireAdmin, ElementsController.createElement);
router.put('/elements/:id', verifyToken, requireAdmin, ElementsController.updateElement);
router.delete('/elements/:id', verifyToken, requireAdmin, ElementsController.deleteElement);

// Sections (protégées - admin requis)
router.post('/sections', verifyToken, requireAdmin, SectionsController.createSection);
router.put('/sections/:id', verifyToken, requireAdmin, SectionsController.updateSection);
router.delete('/sections/:id', verifyToken, requireAdmin, SectionsController.deleteSection);
router.patch('/sections/:id/parent', verifyToken, requireAdmin, SectionsController.moveSection);
router.get('/sections/:id/photo', verifyToken, SectionsController.getPhoto);
// Image envoyée en binaire brut ; limite un peu au-dessus de 5 Mo, la taille exacte est vérifiée par SectionsService
router.put('/sections/:id/photo', verifyToken, requireAdmin, express.raw({ type: 'image/*', limit: '6mb' }), SectionsController.uploadPhoto);
router.delete('/sections/:id/photo', verifyToken, requireAdmin, SectionsController.deletePhoto);

// Users (protégées - admin requis)
router.get('/users', verifyToken, requireAdmin, UsersController.getAllUsers);
router.post('/users', verifyToken, requireAdmin, UsersController.createUser);
router.put('/users/:id', verifyToken, requireAdmin, UsersController.updateUser);
router.patch('/users/:id/role', verifyToken, requireAdmin, UsersController.updateUserRole);
router.patch('/users/:id/garde', verifyToken, requireAdmin, UsersController.updateUserGarde);
router.delete('/users/:id', verifyToken, requireAdmin, UsersController.deleteUser);

// Gardes (protégées - authentification requise)
router.get('/gardes', verifyToken, GardeController.getAllGardes);
router.post('/gardes', verifyToken, requireAdmin, GardeController.createGarde);
router.put('/gardes/:id/responsable', verifyToken, requireAdmin, GardeController.updateResponsable);
router.delete('/gardes/:id', verifyToken, requireAdmin, GardeController.deleteGarde);
router.get('/garde-rotation', verifyToken, GardeController.getRotation);
router.put('/garde-rotation', verifyToken, requireAdmin, GardeController.updateRotation);

// Assignations agents → véhicules par semaine (droits admin / responsable vérifiés dans le service)
router.get('/vehicule-assignments', verifyToken, VehiculeAssignmentsController.getAssignments);
router.put('/vehicule-assignments/:shiftDate', verifyToken, VehiculeAssignmentsController.replaceWeek);

// Retours utilisateurs -> issues GitHub (protégée - authentification requise)
router.post('/feedback', verifyToken, FeedbackController.createFeedback);

export default router;
