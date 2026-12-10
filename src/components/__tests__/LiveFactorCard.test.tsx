import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import LiveFactorCard from '../LiveFactorCard';
import { backend, BackendError, type LiveCarbonFactor } from '../../backend';

const fromClimatiq: LiveCarbonFactor = {
  kgCo2ePerKg: 22.31,
  provider: 'Climatiq',
  factorId: 'b510ce09-872e-82c3-8cbe-823f1ce5ecbc',
  source: 'BEIS',
  year: 2026,
  fetchedAt: '2026-12-10T12:00:00.000Z',
  cached: false,
};

async function renderCard() {
  return render(
    <PaperProvider>
      <LiveFactorCard />
    </PaperProvider>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('LiveFactorCard', () => {
  it('shows the built-in figure on the demo backend', async () => {
    await renderCard();

    expect(await screen.findByText('22.31 kg CO₂e per kg')).toBeTruthy();
    expect(screen.getByText(/Demo mode: Climatiq isn’t connected/)).toBeTruthy();
    expect(screen.getByText('This matches the figure our points use.')).toBeTruthy();
  });

  it('shows where a Climatiq answer came from', async () => {
    jest.spyOn(backend.carbonFactors, 'clothing').mockResolvedValue(fromClimatiq);
    await renderCard();

    expect(await screen.findByText(/From the Climatiq API, BEIS 2026, checked/)).toBeTruthy();
  });

  it('says why when the function fell back to the built-in figure', async () => {
    jest.spyOn(backend.carbonFactors, 'clothing').mockResolvedValue({
      ...fromClimatiq,
      provider: 'built-in',
      fetchedAt: null,
      fallbackReason: 'unauthorized (HTTP 401)',
    });
    await renderCard();

    expect(
      await screen.findByText(/Climatiq didn’t answer \(unauthorized \(HTTP 401\)\)/),
    ).toBeTruthy();
  });

  it('says so when Climatiq’s figure differs from ours', async () => {
    jest
      .spyOn(backend.carbonFactors, 'clothing')
      .mockResolvedValue({ ...fromClimatiq, kgCo2ePerKg: 23.5 });
    await renderCard();

    expect(await screen.findByText('23.5 kg CO₂e per kg')).toBeTruthy();
    expect(screen.getByText(/Our points use 22.31, fixed for this term/)).toBeTruthy();
  });

  it('shows the error and tries again on Retry', async () => {
    const clothing = jest
      .spyOn(backend.carbonFactors, 'clothing')
      .mockRejectedValueOnce(new BackendError('Can’t reach the server.'))
      .mockResolvedValueOnce(fromClimatiq);
    await renderCard();

    expect(await screen.findByText('Can’t reach the server.')).toBeTruthy();
    fireEvent.press(screen.getByText('Retry'));

    expect(await screen.findByText(/From the Climatiq API/)).toBeTruthy();
    expect(clothing).toHaveBeenCalledTimes(2);
  });
});
