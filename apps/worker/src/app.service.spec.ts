import { AppService } from './app.service';

describe('AppService', () => {
  it('can initialize the worker lifecycle', () => {
    const service = new AppService();
    expect(() => service.onModuleInit()).not.toThrow();
  });
});
