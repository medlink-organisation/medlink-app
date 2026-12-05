import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { AppModule } from '../../../app-module';
import { DossierMedical, PageResponse, ResultatExamen } from '../../../models';
import { MedicalRecordService } from '../../../services/medical-record.service';
import { ResultatExamenService } from '../../../services/resultat-examen.service';
import { MesResultatsComponent } from './mes-resultats.component';

describe('MesResultatsComponent', () => {
  const emptyResults: PageResponse<ResultatExamen> = {
    content: [], totalElements: 0, totalPages: 0, size: 10, number: 0, first: true, last: true,
  };
  const emptyRecord: DossierMedical = {
    id: 1,
    patientId: 'patient-1',
    dateCreation: '2026-12-05T10:00:00Z',
    derniereModification: '2026-12-05T10:00:00Z',
    patientNom: 'Patient',
    patientPrenom: 'Nouveau',
    patientEmail: null,
    patientTelephone: null,
    patientDateNaissance: null,
    patientSexe: null,
    comptesRendus: [],
    resultatsExamens: [],
    documentsMedicaux: [],
  };
  const examResult: ResultatExamen = {
    id: 'result-1',
    dossierMedicalId: 1,
    documentMedicalId: 2,
    typeExamen: 'IRM cérébrale',
    dateExamen: '2026-12-04',
    conclusion: 'Examen normal',
    datePublication: '2026-12-05T10:00:00Z',
    nomFichier: 'irm.pdf',
    tailleOctets: 2048,
    praticienNomComplet: 'Dr Exemple',
  };
  const recordWithData: DossierMedical = {
    ...emptyRecord,
    documentsMedicaux: [{
      id: 2,
      dossierMedicalId: 1,
      nomFichier: 'compte-rendu.pdf',
      typeMime: 'application/pdf',
      tailleOctets: 1024,
      dateDepot: '2026-12-05T10:00:00Z',
    }],
    resultatsExamens: [examResult],
  };
  const resultsWithData: PageResponse<ResultatExamen> = {
    content: [examResult], totalElements: 1, totalPages: 1, size: 10, number: 0, first: true, last: true,
  };

  const getMineRecord = vi.fn();
  const getMineResults = vi.fn();

  beforeEach(async () => {
    getMineRecord.mockReset();
    getMineResults.mockReset();
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [
        { provide: MedicalRecordService, useValue: { getMine: getMineRecord } },
        { provide: ResultatExamenService, useValue: { getMine: getMineResults } },
      ],
    }).compileComponents();
  });

  it.each([
    'Aucun dossier médical pour le patient',
    'Aucun dossier médical pour le patient : 7864827034479611111',
  ])('affiche les états vides pour le 404 métier « %s »', (detail) => {
    const missingRecord = httpError(404, detail);
    getMineRecord.mockReturnValue(throwError(() => missingRecord));
    getMineResults.mockReturnValue(throwError(() => missingRecord));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.loading).toBe(false);
    expect(fixture.componentInstance.error).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Aucun dossier médical pour le moment.');
    expect(fixture.nativeElement.textContent).toContain('Aucun document médical pour le moment.');
    expect(fixture.nativeElement.textContent).toContain("Aucun résultat d'examen pour le moment.");
    expect(fixture.nativeElement.querySelector('app-alert[variant="destructive"]')).toBeNull();
  });

  it('ne transforme pas le 404 d’une route inexistante en état vide', () => {
    getMineRecord.mockReturnValue(throwError(() => httpError(404, 'Route inexistante')));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expectLoadError(fixture);
  });

  it.each([401, 403, 500])('conserve l’erreur HTTP %i', (status) => {
    getMineRecord.mockReturnValue(throwError(() => httpError(status, 'Erreur HTTP')));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expectLoadError(fixture);
  });

  it('conserve les erreurs réseau', () => {
    getMineRecord.mockReturnValue(throwError(() => httpError(0, 'Erreur réseau')));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expectLoadError(fixture);
  });

  it('affiche les états vides des listes retournées avec HTTP 200', () => {
    getMineRecord.mockReturnValue(of(emptyRecord));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();
    fixture.componentInstance.activeTab = 'results';
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("Aucun résultat d'examen pour le moment.");

    fixture.componentInstance.activeTab = 'documents';
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucun document médical pour le moment.');
  });

  it('affiche les données médicales retournées avec HTTP 200', () => {
    getMineRecord.mockReturnValue(of(recordWithData));
    getMineResults.mockReturnValue(of(resultsWithData));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();
    fixture.componentInstance.activeTab = 'results';
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('IRM cérébrale');
    expect(fixture.nativeElement.textContent).not.toContain("Aucun résultat d'examen pour le moment.");

    fixture.componentInstance.activeTab = 'documents';
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('compte-rendu.pdf');
    expect(fixture.nativeElement.textContent).not.toContain('Aucun document médical pour le moment.');
  });

  it('laisse la requête des résultats se terminer quand le dossier est absent', () => {
    const resultsResponse = new Subject<PageResponse<ResultatExamen>>();
    getMineRecord.mockReturnValue(throwError(() => httpError(
      404,
      'Aucun dossier médical pour le patient : 7864827034479611111'
    )));
    getMineResults.mockReturnValue(resultsResponse.asObservable());

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expect(resultsResponse.observed).toBe(true);
    expect(fixture.componentInstance.loading).toBe(true);

    resultsResponse.next(emptyResults);
    resultsResponse.complete();
    fixture.detectChanges();

    expect(fixture.componentInstance.loading).toBe(false);
    expect(fixture.componentInstance.error).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Aucun dossier médical pour le moment.');
  });

  function httpError(status: number, detail: string): HttpErrorResponse {
    return new HttpErrorResponse({ status, error: { detail, status } });
  }

  function expectLoadError(fixture: ReturnType<typeof TestBed.createComponent<MesResultatsComponent>>): void {
    expect(fixture.componentInstance.error).toBe('Impossible de charger votre dossier médical.');
    expect(fixture.nativeElement.textContent).not.toContain('Aucun dossier médical pour le moment.');
    expect(fixture.nativeElement.querySelector('app-alert[variant="destructive"]')).not.toBeNull();
  }
});
