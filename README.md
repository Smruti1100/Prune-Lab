#Setup

1.First download the zip file and extract it.

2.Then create a text file with **.env** extension **(it should show only .env and file type should be env)**.

3.Then open that env file in text editor and paste the following lines:

VITE_API_BASE_URL=http://127.0.0.1:5000

VITE_USE_MOCK=false

PRUNE_API_KEY=(Here you need to enter your prune api key)

then save the file.

4.Then install Node.js in your pc.

5.Open a command prompt in the same place where all files are kept and type:

pip install -r requirements.txt **(This will install all the dependencies required by python)**

5.Then open another command prompt in the same place where all files are kept and type:

npm install **(This will configure Node.js)**

after that run this in same window:

npm run dev **(This will give the localhost link and don't close this window)**

6.Then open another command prompt in the same place and type:

python App.py **(Don't close this window)**

7. After this copy the link you got after **npm run dev** and paste it in the browser then the program will run.








# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
