import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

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

  it('affiche un état vide pour le 404 signalant une absence de dossier médical', () => {
    const missingRecord = new HttpErrorResponse({
      status: 404,
      error: { detail: 'Aucun dossier médical pour le patient', status: 404 },
    });
    getMineRecord.mockReturnValue(throwError(() => missingRecord));
    getMineResults.mockReturnValue(throwError(() => missingRecord));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.loading).toBe(false);
    expect(fixture.componentInstance.error).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Aucun dossier médical pour le moment.');
    expect(fixture.nativeElement.querySelector('app-alert[variant="destructive"]')).toBeNull();
  });

  it('conserve les véritables erreurs HTTP', () => {
    getMineRecord.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.error).toBe('Impossible de charger votre dossier médical.');
    expect(fixture.nativeElement.querySelector('app-alert[variant="destructive"]')).not.toBeNull();
  });

  it('ne transforme pas un autre 404 en état vide', () => {
    getMineRecord.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 404,
      error: { detail: 'Route inexistante', status: 404 },
    })));
    getMineResults.mockReturnValue(of(emptyResults));

    const fixture = TestBed.createComponent(MesResultatsComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.error).toBe('Impossible de charger votre dossier médical.');
    expect(fixture.nativeElement.textContent).not.toContain('Aucun dossier médical pour le moment.');
  });

  it('affiche les états vides des résultats et documents retournés avec HTTP 200', () => {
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
});
