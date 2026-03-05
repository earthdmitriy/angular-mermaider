Release checklist:

1. Run tests with `npm run test`
2. Build with `npm run build`
3. Install locally with `npm run install-local`
4. Run local version in angular project `npx angular-mermaider "src/**/*.component.ts"`
5. Validate generated flowcharts
6. Uninstall local version `npm run remove-local`
7. Bump version `npm version patch` or `npm version minor`
8. Push changes
9. Ensure login `npm login`
10. Run `npm publish`

