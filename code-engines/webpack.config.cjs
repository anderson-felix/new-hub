const path = require('node:path');
const webpack = require('webpack');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

// The GUI and all of its loaders use the engine package, independently of Vite/React 18.
module.exports = function configure(mode, context, output, development) {
    const root = '/code-engines/' + mode + '/';
    const src = path.join(context, 'src');
    const styles = {loader: 'style-loader', options: {attrs: {'data-code-engine': mode}}};
    const media = 'src/lib/themes/blocks/';
    const blockMedia = ['default', 'high-contrast'].flatMap(theme => {
        const to = 'static/blocks-media/' + theme;
        const files = [{from: 'node_modules/scratch-blocks/media', context: __dirname, to}];
        if (theme === 'high-contrast') files.push({from: media + 'high-contrast-media/blocks-media', to, force: true});
        files.push({from: media + 'shared-media/blocks-media', to, force: true});
        return files;
    });
    return {
        context,
        mode: development ? 'development' : 'production',
        devtool: false,
        // The VM child compiler also inherits output.filename for its extension worker.
        entry: {editor: path.join(__dirname, 'mount.js')},
        output: {
            path: output, publicPath: root, filename: '[name].js', chunkFilename: 'chunks/[name].[contenthash:12].js',
            library: 'PicodeEngine_' + mode, libraryTarget: 'window', jsonpFunction: 'picodeChunks_' + mode
        },
        resolve: {
            symlinks: false,
            alias: {
                'engine-src': src,
                'text-encoding$': path.join(src, 'lib/tw-text-encoder'),
                'scratch-render-fonts$': path.join(src, 'lib/tw-scratch-render-fonts'),
                'react$': require.resolve('react'),
                'react-dom$': require.resolve('react-dom'),
                'react-redux$': require.resolve('react-redux')
            }
        },
        resolveLoader: {modules: [path.join(__dirname, 'node_modules')]},
        module: {
            rules: [
                {
                    test: /\.m?jsx?$/,
                    include: [src, path.join(__dirname, 'mount.js'), /node_modules[\\/]scratch-[^\\/]+[\\/]src/,
                        /node_modules[\\/]pify/, /node_modules[\\/]@vernier[\\/]godirect/],
                    loader: 'babel-loader',
                    options: {
                        babelrc: false,
                        plugins: ['react-intl'],
                        presets: ['@babel/preset-env', '@babel/preset-react']
                    }
                },
                {test: /\.css$/, include: /node_modules[\\/]codemirror/, use: [styles, 'css-loader']},
                {
                    test: /\.css$/, exclude: /node_modules[\\/]codemirror/,
                    use: [styles, {
                        loader: 'css-loader',
                        options: {modules: true, importLoaders: 1, localIdentName: '[name]_[local]_[hash:base64:5]', camelCase: true}
                    }, {
                        loader: 'postcss-loader',
                        options: {ident: 'postcss', plugins: () => [
                            require('postcss-import'), require('postcss-simple-vars'), require('autoprefixer')
                        ]}
                    }]
                },
                {
                    test: /\.(svg|png|wav|mp3|gif|jpe?g|woff2|hex)$/,
                    loader: 'url-loader', options: {limit: 2048, outputPath: 'static/assets/', esModule: false}
                }
            ]
        },
        optimization: {
            splitChunks: false,
            minimize: !development,
            minimizer: [new TerserPlugin({parallel: false, cache: false, terserOptions: {compress: false}})]
        },
        plugins: [
            new CopyWebpackPlugin({patterns: [
                ...blockMedia,
                {from: 'static/firmware/*.bin', to: 'firmware', flatten: true},
                {from: 'static/mock-models', to: 'mock-models'},
                {from: 'src/lib/default-project/override-default-project.sb3', to: 'exemplo.sb3'}
            ]}),
            // The host supplies project bytes. Compiler traffic uses the same-origin routes.
            new webpack.DefinePlugin({
                'process.env.ROOT': JSON.stringify(root),
                'process.env.DEBUG': false,
                'process.env.ROUTING_STYLE': JSON.stringify('filehash'),
                'process.env.ENABLE_WINDCHIMES': '""',
                'process.env.COMPILER_API_URL': '""',
                'process.env.COMPILER_API_KEY': '""',
                'process.env.MICROPYTHON_FIRMWARE_URL': '""'
            })
        ],
        performance: false
    };
};
