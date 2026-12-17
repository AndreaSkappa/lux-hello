import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|lux-hello': {
                        table: 'sys_aix_color_swatch'
                        id: '3266de56d283576363c84b5283f76754'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '02cb6c7a84b31f1ef3f16c13a2065b3b'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '7f8083186d5023d86017c503961098bd'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '1bbae47078e6acd7ada36e3ca38126f2'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '94cb24c48623ee6e4d1422c66fb5bb6a'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: '3232e95486c2e7c3c443545fe408a3f7'
                    }
                    'aiux-experience|lux-hello': {
                        table: 'sys_aix_experience'
                        id: '07a152bbbc96c990b686cebdc9a63c0c'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: 'd26221a80a58aac443db27b8be5caa8d'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_widget'
                        id: 'b88e4392d1d2717d53530af107cc7422'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_widget'
                        id: 'c2014fb50562cee126017d70f23815d1'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_page'
                        id: '77a3ac6a5fd617c8082989bfc8a3b6e1'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_page'
                        id: '09eab14f1bc260b2afd599a739a644e9'
                    }
                    'aiux-project|x-dei-lux-hello-lux-hello': {
                        table: 'sys_aix_project'
                        id: 'fb53a30c1fed99daed623080b28993db'
                    }
                    'aiux-theme|lux-hello': {
                        table: 'sys_aix_theme'
                        id: '35ce2da8c84d695d4386bc783c3872d7'
                    }
                    'aiux-widget|x-dei-lux-hello-lux-hello-hello-world': {
                        table: 'sys_aix_widget'
                        id: '22abcf08a1b1b6aa9bb8fe39b712df7a'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '1c043760419f48a6b2492adbca863f7a'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '40faded533224e24b75a3a5f28ed81aa'
                    }
                    'sys-analytics-app|lux-hello': {
                        table: 'sys_analytics_app'
                        id: 'b66ce2425f7e83df7f7163656254fcfc'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: 'de3291642e394cf7b5b825914fcbef19'
                        key: {
                            application_file: 'fb53a30c1fed99daed623080b28993db'
                            source_artifact: 'fd4864afbfb64683860f1fa1e4611b8f'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: 'fd4864afbfb64683860f1fa1e4611b8f'
                        key: {
                            name: 'aiux-source fb53a30c1fed99daed623080b28993db'
                        }
                    },
                ]
            }
        }
    }
}
