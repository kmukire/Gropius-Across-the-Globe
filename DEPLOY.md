# Deploy Gropius Globe (Public Website)

This project is set up to auto-deploy to GitHub Pages.

## 1. Push to GitHub

1. Create a GitHub repo (or use your existing one).
2. Push this project to the `main` branch.

## 2. Enable GitHub Pages

1. Open your repo on GitHub.
2. Go to `Settings` -> `Pages`.
3. Under `Build and deployment`, set `Source` to `GitHub Actions`.

## 3. Wait for first deploy

1. Go to `Actions` tab in your repo.
2. Open `Deploy Static Site to GitHub Pages`.
3. Wait until it shows a green check.

Your site will be live at:
- `https://<your-github-username>.github.io/<repo-name>/`

## 4. Update workflow branch if needed

If your default branch is not `main`, edit:
- `.github/workflows/deploy-pages.yml`

Change:
- `branches: [main]`

to your branch name.
