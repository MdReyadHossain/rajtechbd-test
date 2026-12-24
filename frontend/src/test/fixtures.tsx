import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import { ThemeProvider } from 'convertupleads-theme';
import { Provider } from 'react-redux';
import createSagaMiddleware from 'redux-saga';
import rootReducer from '../state/rootReducer';
import rootSaga from '../state/rootSaga';
import {
    AuditLog,
    CoolingIncident,
    Hub,
    Truck,
} from '../types/coldchain.types';

export const mockHubs: Hub[] = [
    { id: 'hub-dhk', code: 'HUB-DHK', name: 'Dhaka Central Cold Hub', lat: 23.8103, lng: 90.4125 },
    { id: 'hub-ctg', code: 'HUB-CTG', name: 'Chattogram Port Hub', lat: 22.3569, lng: 91.7832 },
];

export const mockTrucks: Truck[] = [
    {
        id: '00000000-0000-4000-8000-000000000001',
        code: 'TRK-FRZ-01',
        tempZone: 'FROZEN_MINUS_20',
        currentTempC: -20.2,
        totalCapacity: 14,
        availablePallets: 8,
        bookedPallets: 6,
        utilizationPct: 43,
        status: 'ACTIVE',
        originHub: mockHubs[0],
        destinationHub: mockHubs[1],
        currentLat: 23.46,
        currentLng: 91.18,
        updatedAt: '2026-12-22T12:00:00.000Z',
        activeAllocations: [
            {
                id: 'alloc-1',
                shipmentId: 'shp-1',
                referenceCode: 'SHP-1001',
                cargoType: 'mRNA Vaccine Batch',
                pallets: 6,
                spoilageWindowMinutes: 45,
            },
        ],
    },
    {
        id: '00000000-0000-4000-8000-000000000002',
        code: 'TRK-FRZ-02',
        tempZone: 'FROZEN_MINUS_20',
        currentTempC: -19.8,
        totalCapacity: 12,
        availablePallets: 12,
        bookedPallets: 0,
        utilizationPct: 0,
        status: 'ACTIVE',
        originHub: mockHubs[0],
        destinationHub: mockHubs[1],
        currentLat: 23.52,
        currentLng: 91.05,
        updatedAt: '2026-12-22T12:00:00.000Z',
        activeAllocations: [],
    },
    {
        id: '00000000-0000-4000-8000-000000000003',
        code: 'TRK-CHL-01',
        tempZone: 'CHILLED_2_TO_8',
        currentTempC: 4.1,
        totalCapacity: 14,
        availablePallets: 9,
        bookedPallets: 5,
        utilizationPct: 36,
        status: 'ACTIVE',
        originHub: mockHubs[1],
        destinationHub: mockHubs[0],
        currentLat: 22.95,
        currentLng: 91.42,
        updatedAt: '2026-12-22T12:00:00.000Z',
        activeAllocations: [
            {
                id: 'alloc-2',
                shipmentId: 'shp-2',
                referenceCode: 'SHP-1002',
                cargoType: 'Insulin Vial Lot',
                pallets: 5,
                spoilageWindowMinutes: 60,
            },
        ],
    },
];

export const mockOpenIncident: CoolingIncident = {
    id: '00000000-0000-4000-8000-000000000901',
    truckId: mockTrucks[0].id,
    truck: { ...mockTrucks[0], status: 'COOLING_FAILURE', currentTempC: -4.2 },
    reportedTempC: -4.2,
    remainingSpoilageMinutes: 45,
    distressedPallets: 6,
    status: 'OPEN',
    approvedPlanId: null,
    approvedBy: null,
    version: 1,
    createdAt: new Date(Date.now() - 120_000).toISOString(),
    updatedAt: new Date().toISOString(),
    rescuePlans: [
        {
            id: '00000000-0000-4000-8000-000000000911',
            incidentId: '00000000-0000-4000-8000-000000000901',
            rank: 1,
            aiScore: 91.4,
            etaMinutes: 16,
            allocationsJson: [
                {
                    truckId: mockTrucks[1].id,
                    truckCode: 'TRK-FRZ-02',
                    pallets: 6,
                    etaMinutes: 16,
                },
            ],
            deterministicChecksJson: {
                tempMatch: true,
                capacityVerified: true,
                withinSpoilageWindow: true,
            },
            rationale:
                'Selected TRK-FRZ-02 (6 pallets, ETA 16m) for 6 -20°C Frozen pallets (ETA 16m vs 45m spoilage window; 29m safety buffer). Single-truck transfer avoids split-cargo handling delay.',
            status: 'PROPOSED',
            createdAt: new Date().toISOString(),
        },
        {
            id: '00000000-0000-4000-8000-000000000912',
            incidentId: '00000000-0000-4000-8000-000000000901',
            rank: 2,
            aiScore: 79.2,
            etaMinutes: 27,
            allocationsJson: [
                {
                    truckId: '00000000-0000-4000-8000-000000000004',
                    truckCode: 'TRK-FRZ-03',
                    pallets: 6,
                    etaMinutes: 27,
                },
            ],
            deterministicChecksJson: {
                tempMatch: true,
                capacityVerified: true,
                withinSpoilageWindow: true,
            },
            rationale:
                'Selected TRK-FRZ-03 (6 pallets, ETA 27m) for 6 -20°C Frozen pallets (ETA 27m vs 45m spoilage window; 18m safety buffer). Cross-corridor intercept prioritized for spoilage safety.',
            status: 'PROPOSED',
            createdAt: new Date().toISOString(),
        },
    ],
};

export const mockAuditLogs: AuditLog[] = [
    {
        id: 'aud-1',
        eventType: 'SYSTEM_SEEDED',
        actor: 'SYSTEM',
        entityType: 'SYSTEM',
        entityId: 'seed',
        version: 1,
        details: { hubs: 4, trucks: 8, shipments: 3 },
        createdAt: '2026-12-22T12:00:00.000Z',
    },
    {
        id: 'aud-2',
        eventType: 'BOOKING_CONFIRMED',
        actor: 'OPS-DISPATCHER-UI',
        entityType: 'SHIPMENT',
        entityId: '550e8400-e29b-41d4-a716-446655440000',
        version: 1,
        details: {
            referenceCode: 'SHP-2001',
            cargoType: 'Biologics Cold Batch',
            tempZone: 'FROZEN_MINUS_20',
            totalPallets: 4,
            legs: [{ truckCode: 'TRK-FRZ-01', pallets: 4 }],
        },
        createdAt: '2026-12-22T12:01:00.000Z',
    },
    {
        id: 'aud-3',
        eventType: 'SPLIT_ROLLBACK',
        actor: 'ERP-SURGE-04',
        entityType: 'Shipment',
        entityId: 'SHP-ROLLBACK-04',
        version: null,
        details: {
            reasonCode: 'INSUFFICIENT_CAPACITY',
            reason: 'Insufficient capacity on TRK-FRZ-01: requested 6, available 2',
            rolledBack: true,
        },
        createdAt: '2026-12-22T12:02:00.000Z',
    },
    {
        id: 'aud-4',
        eventType: 'IDEMPOTENT_REPLAY',
        actor: 'ERP-RETRY-GATEWAY',
        entityType: 'IdempotencyKey',
        entityId: 'sim2-retry-storm-999',
        version: null,
        details: { key: 'sim2-retry-storm-999', statusCode: 201 },
        createdAt: '2026-12-22T12:03:00.000Z',
    },
    {
        id: 'aud-5',
        eventType: 'INCIDENT_OPENED',
        actor: 'IOT-SENSOR-TRK-FRZ-01',
        entityType: 'CoolingIncident',
        entityId: '00000000-0000-4000-8000-000000000901',
        version: 1,
        details: {
            truckCode: 'TRK-FRZ-01',
            reportedTempC: -4.2,
            distressedPallets: 6,
            generatedPlansCount: 2,
        },
        createdAt: '2026-12-22T12:04:00.000Z',
    },
    {
        id: 'aud-6',
        eventType: 'RESCUE_APPROVED',
        actor: 'Dispatcher_Alpha',
        entityType: 'INCIDENT',
        entityId: '00000000-0000-4000-8000-000000000901',
        version: 2,
        details: {
            previousVersion: 1,
            newVersion: 2,
            planRank: 1,
            distressedTruckCode: 'TRK-FRZ-01',
            rescueAllocations: [{ truckCode: 'TRK-FRZ-02', pallets: 6, etaMinutes: 16 }],
        },
        createdAt: '2026-12-22T12:05:00.000Z',
    },
    {
        id: 'aud-7',
        eventType: 'OVERRIDE_CONFLICT_REJECTED',
        actor: 'Dispatcher_Beta',
        entityType: 'INCIDENT',
        entityId: '00000000-0000-4000-8000-000000000901',
        version: 2,
        details: {
            expectedVersion: 1,
            currentVersion: 2,
            winningDispatcher: 'Dispatcher_Alpha',
        },
        createdAt: '2026-12-22T12:05:01.000Z',
    },
];

export function createAppTestStore(runSagas = true) {
    const sagaMiddleware = createSagaMiddleware();
    const store = configureStore({
        reducer: rootReducer,
        middleware: (getDefault) =>
            getDefault({ serializableCheck: false }).concat(
                runSagas ? [sagaMiddleware] : [],
            ),
    });
    if (runSagas) {
        sagaMiddleware.run(rootSaga);
    }
    return store;
}

export function renderWithProviders(
    ui: React.ReactElement,
    options?: { runSagas?: boolean; store?: ReturnType<typeof createAppTestStore> },
) {
    const testStore = options?.store ?? createAppTestStore(options?.runSagas ?? false);
    const utils = render(
        <ThemeProvider>
            <Provider store={testStore}>{ui}</Provider>
        </ThemeProvider>,
    );
    return { ...utils, store: testStore };
}

export function extractAllUiCopy(root: HTMLElement = document.body): string {
    const chunks: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
        const val = current.nodeValue?.trim();
        if (val) chunks.push(val);
        current = walker.nextNode();
    }
    const elements = root.querySelectorAll('[aria-label], [title]');
    elements.forEach((el) => {
        const aria = el.getAttribute('aria-label');
        const title = el.getAttribute('title');
        if (aria) chunks.push(aria);
        if (title) chunks.push(title);
    });
    return chunks.join(' \n ');
}
