import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|lux-hello': {
                        table: 'sys_aix_color_swatch'
                        id: '83bf7f283bb6919b5c2caf736476a382'
                    }
                    'aiux-experience-page-rel|x-475313-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '88ea3ac3520cf5e93d589a9718408aa1'
                    }
                    'aiux-experience-page-rel|x-475313-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '9bf20b03cc16fbbaf35e5225f3eb11da'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '9e66661a7703da3bfda2e389e9f200f5'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '75522ff00b3ae062a6ff45bc05653362'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'fdc636ec54fe93187f03083beff9d5d1'
                    }
                    'aiux-experience|lux-hello': {
                        table: 'sys_aix_experience'
                        id: 'f4c9b9982e49693d657c7a9b26700bf7'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: '6447907c7fb7a4d4c4fe2fba13484545'
                    }
                    'aiux-page-widget|x-475313-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_widget'
                        id: 'c38519f315d58fa544a4d1d2799e23ff'
                    }
                    'aiux-page-widget|x-475313-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_widget'
                        id: 'b83cc9c10429d549dff29a11a9753a6a'
                    }
                    'aiux-page|x-475313-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_page'
                        id: '1c3e6fe081aa8c76f87f84ea23544677'
                    }
                    'aiux-page|x-475313-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_page'
                        id: '59b62eb3ba9d9afc6cd7fbea0e027608'
                    }
                    'aiux-project|x-475313-lux-hello-lux-hello': {
                        table: 'sys_aix_project'
                        id: 'bb0e6edc5c7f8d73d474b9d72328fe16'
                    }
                    'aiux-theme|lux-hello': {
                        table: 'sys_aix_theme'
                        id: '4ca769f68380de7dbf47020132e528a8'
                    }
                    'aiux-widget|x-475313-lux-hello-lux-hello-hello-world': {
                        table: 'sys_aix_widget'
                        id: 'e0109b21b67f91f0a946fa8eb1f7cbd9'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '41af0695cff64d2ab04c1f0a5dadaf47'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '4b6db2860a3c4a05a3991b0617a52c77'
                    }
                    'sys-analytics-app|lux-hello': {
                        table: 'sys_analytics_app'
                        id: 'cbdb851759431c29d3b8969897ea6f0b'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '62849621d409413aab69aca9cc887193'
                        key: {
                            application_file: 'bb0e6edc5c7f8d73d474b9d72328fe16'
                            source_artifact: 'e978b2f60a47446da7dc62326c11d9ef'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: 'e978b2f60a47446da7dc62326c11d9ef'
                        key: {
                            name: 'aiux-source bb0e6edc5c7f8d73d474b9d72328fe16'
                        }
                    },
                ]
            }
        }
    }
}
