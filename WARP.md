# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is the `cf_ai_lab` repository - an experimental lab environment for AI-related development and research. The repository is currently in its initial state and ready for development.

**Repository:** https://github.com/akagami-harsh/cf_ai_lab.git

## Development Commands

Since this repository is in its initial state, standard development commands will depend on the technology stack that gets implemented. Common patterns for AI/ML projects:

### Git Operations

```bash
# Check repository status
git status

# View commit history
git log --oneline

# Create and switch to feature branch
git checkout -b feature/your-feature-name

# Stage and commit changes
git add .
git commit -m "Description of changes"

# Push changes to remote
git push origin your-branch-name
```

## Project Structure

The repository currently contains:

- `README.md` - Basic project identifier
- `.git/` - Git version control metadata

As the project develops, typical AI lab structure might include:

- `src/` or `lib/` - Source code
- `notebooks/` - Jupyter notebooks for experimentation
- `data/` - Dataset storage (with proper .gitignore)
- `models/` - Trained model artifacts
- `experiments/` - Experimental code and results
- `tests/` - Test suites
- `docs/` - Documentation
- `requirements.txt` or `pyproject.toml` - Python dependencies
- `Dockerfile` - Containerization
- `.env.example` - Environment variable templates

## Development Guidelines

### Initial Setup

When beginning development in this repository:

1. **Choose Technology Stack**: Determine primary language(s) and frameworks
2. **Set Up Dependencies**: Create appropriate dependency management files
3. **Configure Development Environment**: Set up linting, formatting, and testing tools
4. **Implement CI/CD**: Configure automated testing and deployment pipelines
5. **Update Documentation**: Keep this WARP.md file updated as the project evolves

### Version Control Best Practices

- Use descriptive commit messages
- Create feature branches for new development
- Keep the main branch stable and deployable
- Use pull requests for code review

## Future Development Notes

This repository is positioned for AI/ML experimentation and development. When adding new functionality:

- Consider whether code belongs in experimental notebooks or production-ready modules
- Implement proper data handling and model versioning practices
- Use environment variables for sensitive configuration
- Document experimental results and learnings
- Consider reproducibility for all experiments

## Repository Maintenance

As this project grows, remember to:

- Update this WARP.md file with specific build, test, and deployment commands
- Add architecture details once the codebase structure is established
- Include any project-specific conventions or patterns that emerge
- Document any external dependencies or API integrations
